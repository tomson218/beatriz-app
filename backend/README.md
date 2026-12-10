# Backend — API Server

A REST API (`/api/v2`) built with Express and Mongoose. It handles accounts, events, seat availability, orders, online (Stripe) and offline payments, discount codes, the event forums, PDF tickets and confirmation emails. It is written in TypeScript, and Node.js 22.18+ runs it directly with no build step.

How the backend fits into the whole app is described in the [main README](../README.md#architecture).

## Features

-   **Auth**: sign-up, login, Google and Facebook login, logout; a JWT access token (Bearer) plus a refresh token in an httpOnly cookie (`POST /auth/refresh`); a welcome email after sign-up
-   **Roles and access**: `protect`, `restrictTo('admin', 'worker')` and `restrictToSelfOr(...)` (the owner of a resource or one of the given roles)
-   **Users**: own profile, editing own details, the cart, favourite events, own orders and tickets; user management for admins
-   **Events**: CRUD for admins and workers, an image upload (Multer), upcoming events only, free seats per sector, occupied seats per sector and block
-   **Checkout validation**: seats, prices, ticket types and discount codes are recalculated on the server, so the client cannot change them
-   **Online payments**: a Stripe Checkout session and a signed webhook (`checkout.session.completed`) that creates the order and tickets, marks the discount code as used, clears the cart and emails the PDF tickets
-   **Offline payments**: a `pending` order that reserves the seats. An admin approves it (`paid`, which sends the email and PDF) or rejects it (`rejected`, which frees the seats). A background job marks orders unpaid after 48 hours as `expired`
-   **Discount codes**: percentage discounts with expiry dates, a minimum order value and single use per user
-   **Forum**: posts for each event
-   **PDF tickets**: generated with PDFKit and sent as an email attachment with Nodemailer
-   **Errors**: one JSON error shape (`{ status: 'fail' | 'error', message }`) for app errors, Mongoose errors, invalid JSON, oversized bodies, JWT errors and upload errors; no HTML error pages and no stack traces for client errors
-   **Security**: Helmet headers, a CORS allow-list (`CLIENT_URL`), rate limiting on `/auth`, `trust proxy`, ObjectId validation for route params
-   **API docs**: OpenAPI spec and Swagger UI at `/api-docs`; every endpoint can be called from the browser

## Tools

### Runtime and language

| Tool              | Version | Used for                                                                                                     |
| ----------------- | ------- | ------------------------------------------------------------------------------------------------------------ |
| Node.js           | 22.18+  | Runs the TypeScript sources directly (type stripping); `--env-file` and `--watch` replace dotenv and nodemon |
| TypeScript        | 5.9     | Types and editor checks (ESM, NodeNext, explicit `.ts` imports)                                              |
| `@beatriz/shared` | local   | Shared types, DTOs, Mongoose schemas, enums and constants                                                    |

### Server and HTTP

| Tool               | Version | Used for                                                                |
| ------------------ | ------- | ----------------------------------------------------------------------- |
| Express            | 4.22    | HTTP server, routing, JSON and urlencoded body parsing, static files    |
| helmet             | 8.3     | Security HTTP headers (CSP in production)                               |
| cors               | 2.8     | CORS with an allow-list of origins and credentials (the refresh cookie) |
| express-rate-limit | 8.7     | Rate limiting on `/api/v2/auth` (20 requests per 15 minutes)            |
| morgan             | 1.12    | Request logging in development                                          |
| multer             | 1.4     | Event image uploads to `public/images/events` (images only)             |

### Database

| Tool      | Version | Used for                                                                      |
| --------- | ------- | ----------------------------------------------------------------------------- |
| MongoDB   | —       | Database (local or Atlas)                                                     |
| Mongoose  | 8.24    | Models, queries, population, validation (schemas come from `@beatriz/shared`) |
| bcryptjs  | 2.4     | Password hashing (in the user schema in `@beatriz/shared`)                    |
| validator | 13.15   | Email validation (in the user schema in `@beatriz/shared`)                    |

### Auth

| Tool         | Version | Used for                                                 |
| ------------ | ------- | -------------------------------------------------------- |
| jsonwebtoken | 9.0     | Signing and verifying access and refresh tokens          |
| jwt-decode   | 4.0     | Reading the email and Google ID from the Google ID token |
| axios        | 1.21    | Checking Facebook access tokens against the Graph API    |

### Payments, email and documents

| Tool         | Version | Used for                                                      |
| ------------ | ------- | ------------------------------------------------------------- |
| Stripe (SDK) | 15.12   | Checkout sessions and verifying webhook signatures            |
| Stripe CLI   | —       | Forwarding webhooks to `localhost` in development             |
| Nodemailer   | 6.10    | Emails through Gmail SMTP (welcome email, order confirmation) |
| PDFKit       | 0.15    | PDF tickets attached to the confirmation email                |

### API documentation

| Tool               | Version | Used for                                                         |
| ------------------ | ------- | ---------------------------------------------------------------- |
| swagger-jsdoc      | 6.3     | Builds the OpenAPI spec (`swagger.ts`)                           |
| swagger-ui-express | 5.0     | Serves Swagger UI at `/api-docs` (with Try it out and Authorize) |

### Testing

| Tool                | Version | Used for                                                                 |
| ------------------- | ------- | ------------------------------------------------------------------------ |
| Vitest              | 2.1     | Test runner, assertions, `vi.mock` for Mongoose models, Stripe and email |
| @vitest/coverage-v8 | 2.1     | Coverage (text, HTML and lcov reports)                                   |
| Supertest           | 7.3     | Integration tests through the real Express app                           |

### Code quality

| Tool                        | Version | Used for                                                 |
| --------------------------- | ------- | -------------------------------------------------------- |
| ESLint + @typescript-eslint | 8.57    | Linting (`npm run lint`)                                 |
| Prettier                    | 3.3     | Formatting (tabs, width 120, single quotes); root config |

`package.json` also lists packages that the code no longer imports: the `@babel/*` packages, `react`, `react-dom`, `@react-pdf/renderer`, `body-parser`, `dotenv`, `express-session`, `mongoose-timestamp`, `path` and `mongodb-memory-server`. They are left over from earlier versions and can be removed.

## Quick Start

### Requirements

-   **Node.js** 22.18+
-   **MongoDB**: a local instance or MongoDB Atlas
-   **Stripe** account (test keys)

### Installation

From the project root:

```bash
npm install
```

### Configuration

Create `backend/.env.local` (template: `backend/.env.example`):

```env
DATABASE=mongodb://localhost:27017/beatriz   # connection string (<PASSWORD> is replaced with DATABASE_PASSWORD)
DATABASE_PASSWORD=your_password
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:5173             # CORS allow-list and Stripe redirect URLs (comma-separated)
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret       # falls back to JWT_SECRET
JWT_REFRESH_EXPIRES_IN=7d
STRIPE_SK=sk_test_...
STRIPE_ENDPOINT_SECRET=whsec_...
GOOGLE_MAIL_USERNAME=your_email@gmail.com    # Gmail account used to send emails
GOOGLE_MAIL_PASSWORD=your_app_password
```

### Running

```bash
# From the project root
npm run dev:backend

# Or from backend/
npm start          # single run
npm run dev        # restarts on file changes (node --watch)
```

The server starts on `PORT` (default `3000`).

### Stripe webhook (development)

```bash
stripe login
stripe listen --forward-to localhost:3000/api/v2/webhooks/stripe
```

## Structure

```text
backend/
├── modules/            # Domain modules: <name>.routes, .controller, .service, .model, .mapper, .type
│   ├── auth/           # Sign-up, login, social login, token refresh
│   ├── users/          # Profile, cart, favourites, user management
│   ├── events/         # Events CRUD, availability, occupied seats
│   ├── orders/         # Offline orders, order statuses, expiry job (orders.job.ts)
│   ├── tickets/        # Tickets
│   ├── posts/          # Event forum
│   ├── discountCodes/  # Discount codes
│   ├── payments/       # Stripe checkout sessions, order finalisation
│   └── webhooks/       # Stripe webhook
├── shared/middleware/  # protect / restrictTo, error handler, ObjectId validation
├── utils/              # Prices and discounts, checkout validation, JWT, email, PDF, uploads, formatting
├── scripts/            # One-off scripts (database migrations)
├── tests/
│   ├── helpers/        # mockQuery, catchError / catchAsyncError
│   ├── unit/           # Unit tests, mirroring the source layout
│   └── integration/    # Tests through the real Express app (Supertest)
├── app.ts              # Express app (middleware and routers)
├── index.ts            # Entry point (DB connection, expiry job, server start)
├── swagger.ts          # OpenAPI spec
└── vitest.config.ts    # Test configuration
```

Each module follows `routes → controller → service → model`. Controllers stay thin: they call the service, map the result to a DTO and send `{ status: 'success', data }`. Business logic lives in the services. Conventions: [`ai-docs/backend-conventions.md`](../ai-docs/backend-conventions.md).

## API Documentation (Swagger)

With the server running, open **<http://localhost:3000/api-docs>** (Swagger UI). The spec lives in [`swagger.ts`](./swagger.ts).

1. Expand an endpoint and click **Try it out**. Endpoints that take a body come with a ready-to-send example; edit it if needed and click **Execute**.
2. Most endpoints need a logged-in user. Call `POST /api/v2/auth/login`, copy `data.accessToken` from the response, click **Authorize** (top right) and paste the token. It is kept across page reloads.
3. Endpoints marked with a role (e.g. _admin_ or _admin, worker_) also need a user with that role; otherwise they return `403`.

`tests/unit/swagger.test.ts` checks that every endpoint that reads a body has an example and that every protected endpoint asks for the token, so the documentation stays usable when endpoints change.

## API Endpoints

All paths start with `/api/v2`. Every endpoint except sign-up, login, refresh, social login and the Stripe webhook needs a logged-in user.

### Authentication (`/auth`, rate limited)

| Method | Path             | Description                                    |
| ------ | ---------------- | ---------------------------------------------- |
| POST   | `/auth/signup`   | Register a new user                            |
| POST   | `/auth/login`    | Log in                                         |
| POST   | `/auth/refresh`  | New access token from the refresh-token cookie |
| POST   | `/auth/logout`   | Log out (clears the cookie)                    |
| POST   | `/auth/google`   | Log in with Google                             |
| POST   | `/auth/facebook` | Log in with Facebook                           |

### Users (`/users`)

| Method | Path                            | Description                                   |
| ------ | ------------------------------- | --------------------------------------------- |
| GET    | `/users`                        | Get all users (admin)                         |
| GET    | `/users/me`                     | Get your own profile                          |
| PATCH  | `/users/me`                     | Update your own details                       |
| PUT    | `/users/me/cart`                | Replace your own cart                         |
| GET    | `/users/me/favourites`          | Get favourite events                          |
| POST   | `/users/me/favourites`          | Add an event to favourites                    |
| DELETE | `/users/me/favourites/:eventId` | Remove an event from favourites               |
| GET    | `/users/me/orders`              | Get your own orders                           |
| GET    | `/users/me/tickets`             | Get your own tickets                          |
| GET    | `/users/:id`                    | Get a user (owner or admin)                   |
| PATCH  | `/users/:id`                    | Edit a user (admin)                           |
| GET    | `/users/:id/orders`             | Get a user's orders (owner or admin)          |
| GET    | `/users/:id/tickets`            | Get a user's tickets (owner, admin or worker) |

### Events (`/events`)

| Method | Path                                             | Description                                   |
| ------ | ------------------------------------------------ | --------------------------------------------- |
| GET    | `/events`                                        | Get upcoming events                           |
| POST   | `/events`                                        | Create an event with an image (admin, worker) |
| GET    | `/events/:id`                                    | Get event details                             |
| PATCH  | `/events/:id`                                    | Update an event (admin, worker)               |
| DELETE | `/events/:id`                                    | Delete an event (admin, worker)               |
| GET    | `/events/:eventId/posts`                         | Get the event's posts                         |
| POST   | `/events/:eventId/posts`                         | Add a post to the event                       |
| GET    | `/events/:eventId/availability`                  | Get free seats per sector                     |
| GET    | `/events/:eventId/occupied-seats?sector=&block=` | Get occupied seats                            |

### Orders, tickets and posts

| Method | Path              | Description                                                            |
| ------ | ----------------- | ---------------------------------------------------------------------- |
| GET    | `/orders?status=` | Get orders, optionally filtered by status (admin)                      |
| POST   | `/orders`         | Place an order with offline payment (expires if unpaid after 48 hours) |
| PATCH  | `/orders/:id`     | Approve (`paid`) or reject (`rejected`) an offline payment (admin)     |
| GET    | `/tickets`        | Get all tickets (admin, worker)                                        |
| GET    | `/posts`          | Get all posts                                                          |

### Discount codes (`/discount-codes`)

| Method | Path                    | Description                 |
| ------ | ----------------------- | --------------------------- |
| GET    | `/discount-codes`       | Get discount codes (admin)  |
| POST   | `/discount-codes`       | Add a discount code (admin) |
| POST   | `/discount-codes/apply` | Apply a discount code       |

### Payments

| Method | Path                 | Description                                  |
| ------ | -------------------- | -------------------------------------------- |
| POST   | `/checkout-sessions` | Create a Stripe checkout session             |
| POST   | `/webhooks/stripe`   | Stripe webhook (raw body, signature checked) |

## Payment Flow

```text
Frontend (OrderSummary)
    ↓ POST /checkout-sessions { products: CartTicket[] }
Backend (payments service)
    ↓ Validates seats, prices and the discount code (utils/checkout.ts)
    ↓ Saves the tickets in user.cart
    ↓ Creates a Stripe session and returns session.url
Frontend → redirect to Stripe Checkout
    ↓ User pays
Stripe → POST /webhooks/stripe { event: checkout.session.completed }
Backend (webhook controller → payments service)
    ↓ Verifies the signature (STRIPE_ENDPOINT_SECRET)
    ↓ Creates the Order and the Tickets
    ↓ Marks the discount code as used
    ↓ Generates the PDF and sends the confirmation email
    ↓ Clears the cart
Frontend → /success
```

Offline orders (`POST /orders`) go through the same checkout validation and are saved as `pending`, together with their tickets, so the seats are reserved. An admin approves the order (`paid`: tickets active, email with PDF) or rejects it (`rejected`: tickets removed). `orders.job.ts` runs every minute and marks orders that are still unpaid after 48 hours as `expired` (tickets removed).

## Tests

```bash
# From backend/
npm test               # single run
npm run test:watch     # watch mode
npm run test:coverage  # with coverage (HTML in coverage/index.html)
npm run --silent test:quiet   # failures only + a summary line
npm run lint           # ESLint
```

| Type           | Location                                           | What is tested                                                                                                 |  Files |   Tests |
| -------------- | -------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -----: | ------: |
| Unit           | `tests/unit/utils/`                                | Pure functions: prices and discounts, checkout validation, JWT tokens, Facebook auth, PDF, formatting          |      7 |     136 |
| Unit           | `tests/unit/modules/<module>/*.service.test.ts`    | Service logic; Mongoose models, Stripe and email are mocked (`vi.mock`), so no database is needed              |      8 |     156 |
| Unit           | `tests/unit/modules/` (others)                     | Mappers (document → DTO) and the Stripe webhook controller                                                     |      2 |      14 |
| Unit           | `tests/unit/shared/`, `tests/unit/swagger.test.ts` | The error handler, and the Swagger spec (examples for bodies, the token on protected endpoints)                |      2 |      19 |
| **Unit total** |                                                    |                                                                                                                | **19** | **325** |
| Integration    | `tests/integration/`                               | Requests through the real Express app (Supertest): 404, invalid JSON, missing token, CORS, no HTML error pages |      1 |       6 |
| **Total**      |                                                    |                                                                                                                | **20** | **331** |

Each test computes a `result` and compares it with an `expected` value. Errors are captured with `catchError` / `catchAsyncError` from `tests/helpers/catchError.ts`, and Mongoose query chains are mocked with `mockQuery`. Environment variables for tests live in `.env.test` (fake values, committed). `vitest.config.ts` reads only that file, so tests never see the real secrets from `.env.local`. Testing guide: [`ai-docs/backend-testing.md`](../ai-docs/backend-testing.md).

### Coverage

Results of `npm run test:coverage` (December 2026, 331 tests):

| Area                                  |     Lines | Notes                                                                                                                              |
| ------------------------------------- | --------: | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Total**                             | **71.4%** | 1,327 / 1,858 lines; branches 96.3%, functions 73.8%                                                                               |
| `modules/*/*.service.ts`              |      100% | Every service, including payments, offline orders and expiry                                                                       |
| `modules/*/*.mapper.ts`               |      100% |                                                                                                                                    |
| `modules/*/*.routes.ts`, `*.model.ts` |      100% | Loaded by the integration tests                                                                                                    |
| `app.ts`                              |       94% | Covered by the integration tests                                                                                                   |
| `utils/`                              |       91% | 100% for prices, discounts, checkout, JWT, Facebook auth, PDF; `email.ts` (Nodemailer) and `images.ts` (Multer config) only partly |
| `shared/middleware/`                  |       71% | Error handler 97%; `protect` / `restrictTo` and the ObjectId check only through the integration tests                              |
| `modules/*/*.controller.ts`           |       15% | The Stripe webhook controller is 93%; the other controllers only pass data to the services and need more integration tests         |
| `modules/orders/orders.job.ts`        |        0% | The `setInterval` wrapper; the expiry logic itself is tested in the orders service                                                 |
