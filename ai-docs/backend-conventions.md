# Backend conventions

Express + Mongoose API in `backend/`, ESM TypeScript run natively by Node 22.18+ (no build step, no Babel/tsx).

## Modules

-   Each domain lives in `backend/modules/<name>/` and follows `routes → controller → service → model`, plus `mapper` (document → DTO) and `type`. New module: skill `add-backend-module`; new endpoint: skill `add-endpoint`.
-   Controllers are thin: call the service, map the result to a DTO, respond with `{ status: 'success', data: {...} }`, and pass errors to `next(error)`.
-   Business logic lives in services; reusable helpers in `backend/utils/`.
-   `*.model.ts` files only call `model('X', schema)`: the Mongoose schemas live in `shared/schemas/` (see [Shared module](#shared-module)).

## App wiring

-   `backend/app.ts` wires middleware and mounts routers under `/api/v2/*`. `backend/index.ts` connects to Mongo, starts the offline-order expiry job (`modules/orders/orders.job.ts`, every 60 minutes) and listens.
-   The Stripe webhook route needs the raw body: `app.ts` skips `express.json` for `/api/v2/webhooks`.
-   Every route is documented in `backend/swagger.ts` (body-taking endpoints need an example, protected ones declare bearer auth; a test enforces it).

## Errors

-   `backend/shared/middleware/errorHandler.ts` turns every error into `{ status: 'fail' | 'error', message }` with a plain `if` chain in `toHttpError`.
-   Throw `new AppError(message, statusCode)` from `backend/utils/appError.ts` to get a 4xx response.

## Auth

-   `protect` and `restrictTo('admin', 'worker')` from `backend/shared/middleware/authMiddleware.ts`.
-   JWT access token (Bearer) + refresh endpoint `/auth/refresh`. Roles: `user`, `worker`, `admin`.

## Payments

-   Online: frontend `POST /checkout-sessions` → backend saves the cart on the user and creates a Stripe session → Stripe `checkout.session.completed` webhook → create Order + Tickets, mark the discount code used, generate the PDF, email it, clear the cart.
-   Offline (bank transfer): `backend/utils/offlinePayment.ts`; pending orders expire via the job above.
-   Details and local testing with the Stripe CLI: skill `stripe-flow`.

## Code style

-   ESM with **explicit `.ts` extensions in relative imports** (NodeNext).
-   Prettier: tabs (width 4), `printWidth` 120, single quotes, `arrowParens: avoid`.

## Shared module

-   `shared/` (`@beatriz/shared`) is the single source of truth for data shapes: types, Mongoose schemas, enums, constants.
-   Import through explicit subpath exports, e.g. `@beatriz/shared/events`, `@beatriz/shared/enums/userRoles`, `@beatriz/shared/schemas/eventSchema`.
-   **A new file in `shared/` must be added to `exports` in `shared/package.json`.**
