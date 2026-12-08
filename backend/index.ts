import app from './app.ts';
import connectDB from './database.ts';
import { startOfflineOrderExpiryJob } from './modules/orders/orders.job.ts';

// A crash we did not expect: log it and stop, the process manager restarts the app.
process.on('uncaughtException', (err: Error) => {
	console.error('Uncaught exception. Application terminated.');
	console.error(err.name, err.message);
	process.exit(1);
});

await connectDB();

startOfflineOrderExpiryJob();

const port = process.env.PORT || 3000;
export const server = app.listen(port, () => {
	console.log(`Application running on port ${port}...`);
});

process.on('unhandledRejection', (err: Error) => {
	console.error('Unhandled promise rejection. Application terminated.');
	console.error(err.name, err.message);
	server.close(() => {
		process.exit(1);
	});
});
