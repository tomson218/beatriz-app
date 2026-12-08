import express, { type Express, type Request, type Response, type NextFunction } from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import userRouter from './modules/users/users.routes.ts';
import cors from 'cors';
import eventRouter from './modules/events/events.routes.ts';
import paymentRoutes from './modules/payments/payments.routes.ts';
import path from 'path';
import ticketRoutes from './modules/tickets/tickets.routes.ts';
import discountCodeRoutes from './modules/discountCodes/discountCodes.routes.ts';
import postRoutes from './modules/posts/posts.routes.ts';
import webhookRoutes from './modules/webhooks/webhooks.routes.ts';
import orderRoutes from './modules/orders/orders.routes.ts';
import authRouter from './modules/auth/auth.routes.ts';
import swaggerDocs from './swagger.ts';
import { errorHandler, notFoundHandler } from './shared/middleware/errorHandler.ts';
import { AppError } from './utils/appError.ts';

const app: Express = express();

const allowedOrigins = (process.env.CLIENT_URL ?? 'http://localhost:5173')
	.split(',')
	.map(origin => origin.trim())
	.filter(Boolean);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
	helmet({
		contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
		xPoweredBy: false,
	}),
);

app.use(
	cors({
		origin: (origin, callback) => {
			if (!origin || allowedOrigins.includes(origin)) {
				callback(null, true);
				return;
			}

			callback(new AppError('Not allowed by CORS', 403));
		},
		credentials: true,
	}),
);

// Zdjęcia wydarzeń i użytkowników (public/images). Helmet domyślnie ustawia `Cross-Origin-Resource-Policy: same-origin`,
// co blokuje ładowanie obrazków przez frontend działający na innym originie, więc dla plików statycznych zezwalamy na `cross-origin`.
app.use(
	express.static(path.join(import.meta.dirname, 'public'), {
		setHeaders: res => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
	}),
);

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000,
	max: 20,
	standardHeaders: true,
	legacyHeaders: false,
	message: {
		status: 'fail',
		message: 'Too many requests. Please try again later.',
	},
});

app.use('/api/v2/auth', authLimiter);

if (process.env.NODE_ENV === 'development') {
	app.use(morgan('dev'));
}

app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// The Stripe webhook checks its signature against the raw body, so it must not be parsed as JSON here.
const parseJson = express.json({ limit: '10mb' });
const parseJsonExceptWebhooks = (req: Request, res: Response, next: NextFunction): void => {
	if (req.originalUrl.startsWith('/api/v2/webhooks')) {
		next();
		return;
	}
	parseJson(req, res, next);
};
app.use(parseJsonExceptWebhooks);

app.use('/api/v2/auth', authRouter);
app.use('/api/v2/users', userRouter);
app.use('/api/v2/events', eventRouter);
app.use('/api/v2/checkout-sessions', paymentRoutes);
app.use('/api/v2/webhooks/stripe', webhookRoutes);
app.use('/api/v2/orders', orderRoutes);
app.use('/api/v2/tickets', ticketRoutes);
app.use('/api/v2/discount-codes', discountCodeRoutes);
app.use('/api/v2/posts', postRoutes);

swaggerDocs(app);

// Must stay last: unknown paths get a JSON 404, and every error passed to next(error) becomes a JSON response.
app.all('*', notFoundHandler);
app.use(errorHandler);

export default app;
