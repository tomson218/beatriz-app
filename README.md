# Beatriz App — Event Ticket Booking System

A full-stack web app for booking event tickets. Users browse events, pick a hall sector, a zone and seats, apply a discount code, and pay online (Stripe) or offline (bank transfer). The tickets arrive by email as a PDF. Each event also has its own forum, and admins confirm offline payments in an admin panel.

The whole project is written in **TypeScript** and organised as an **npm workspaces monorepo**: an Express + MongoDB API, a React + Vite client, and a shared package that holds the data contract both sides use.

## Contents

-   [Features](#features)
-   [Main Tools](#main-tools)
-   [Architecture](#architecture)
-   [Tests and Coverage](#tests-and-coverage)
-   [Quick Start](#quick-start)
-   [Screenshots](#screenshots)

## Features

**Events**

-   List of upcoming events with client-side filters (name, date, category, star, price range, numbered seats or not)
-   Event details page with prices per ticket type
-   Favourite events (add / remove, separate favourites page)
-   Event forum: every event has its own discussion thread

**Buying tickets**

-   Step-by-step purchase: hall sector → zone (block) → seats (only for events with numbered seats) → ticket types → summary
-   Live seat map with free / selected / taken seats, so a seat that is already taken cannot be booked
-   Ticket types (normal, child, VIP) with separate prices; for events without numbered seats, a ticket counter split by type
-   Discount codes, checked on the server (expired, already used, minimum order value)
-   **Online payment** with Stripe Checkout, finalised by a signed Stripe webhook
-   **Offline payment** (bank transfer): the order waits 48 hours with a countdown and expires on its own if unpaid
-   PDF tickets sent by email after payment; tickets in the app show a QR code

**Accounts**

-   Sign-up and login with email and password, Google or Facebook
-   Short-lived JWT access token plus a refresh token in an httpOnly cookie, with silent refresh on a `401`
-   User profile and editing your own details
-   "My tickets" (upcoming / all) and order history with order statuses
-   Roles: `user`, `worker`, `admin`

**Administration**

-   Admin panel: add events (with an image upload) and approve or reject pending offline payments
-   Role-protected API endpoints for managing users, events, orders, tickets and discount codes

**Platform**

-   REST API documented with Swagger UI, where every endpoint can be called from the browser
-   Security middleware: Helmet headers, a CORS allow-list, rate limiting on the auth endpoints
-   One JSON error format for every error (`{ status, message }`)
-   FAQ page; the UI is in Polish

## Main Tools

| Area         | Tools                                                                               |
| ------------ | ----------------------------------------------------------------------------------- |
| Language     | TypeScript 5 (backend run natively by Node.js 22.18+, with no build step)           |
| Backend      | Express 4, Mongoose 8 / MongoDB, JSON Web Tokens, Swagger (OpenAPI)                 |
| Frontend     | React 18, Vite 5, React Router 6, TanStack Query 5, React Hook Form, Axios          |
| UI           | Tailwind CSS 3, shadcn/ui (Radix UI), CSS Modules                                   |
| Integrations | Stripe Checkout and webhooks, Google and Facebook login, Nodemailer (Gmail), PDFKit |
| Testing      | Vitest 2, Testing Library, MSW 2, Supertest, V8 coverage                            |
| Code quality | ESLint, Prettier, `tsc` type checks                                                 |
| Repository   | npm workspaces (`backend`, `frontend`, `shared`)                                    |

Full lists, with versions and what each tool is used for: [`backend/README.md`](./backend/README.md#tools) and [`frontend/README.md`](./frontend/README.md#tools).

## Architecture

### System overview

```mermaid
flowchart LR
    subgraph Browser
        FE["React SPA<br/>(Vite, TanStack Query)"]
    end

    subgraph Server["Node.js API (Express)"]
        MW["Middleware<br/>helmet · cors · rate limit · auth"]
        MOD["Domain modules<br/>routes → controller → service → model"]
        JOB["Offline-order expiry job<br/>(every minute)"]
    end

    SH[["@beatriz/shared<br/>types · schemas · enums"]]
    DB[(MongoDB)]
    STRIPE[Stripe Checkout]
    MAIL[Gmail SMTP]
    OAUTH[Google / Facebook]

    FE -- "REST /api/v2 (JSON, Bearer JWT)" --> MW --> MOD
    MOD -- Mongoose --> DB
    JOB --> DB
    MOD -- "create session" --> STRIPE
    STRIPE -- "webhook checkout.session.completed" --> MOD
    FE -- "redirect to pay" --> STRIPE
    MOD -- "email + PDF tickets" --> MAIL
    FE -- "login popup" --> OAUTH
    MOD -- "Facebook Graph API" --> OAUTH
    SH -.- FE
    SH -.- MOD
```

The app has three parts:

| Workspace   | Role                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `shared/`   | `@beatriz/shared`: the data contract. TypeScript types and DTOs, Mongoose schemas, enums (statuses, roles, sectors), constants |
| `backend/`  | REST API under `/api/v2`, business rules, payments, emails, PDF generation and the background job                              |
| `frontend/` | Single-page app that talks to the API only through one Axios client                                                            |

### One data contract: `@beatriz/shared`

Both sides import their data shapes from the same package, so a change to an order or an event type shows up as a type error on both sides at once.

-   **Mongoose schemas** live in `shared/schemas/`. The backend only calls `model('X', schema)`, and the model types are inferred from the schemas (`InferSchemaType`).
-   **DTOs** (`EventDto`, `OrderDto`, …) describe what the API returns and what the frontend reads.
-   **Enums and constants** (order statuses, user roles, sectors, ticket types, hall capacity) are the same on both sides.
-   The package is consumed as TypeScript source through explicit subpath exports (`@beatriz/shared/events`, `@beatriz/shared/enums/userRoles`), so it has no build step.

### Backend: layered modules

Each domain (`auth`, `users`, `events`, `orders`, `tickets`, `posts`, `discountCodes`, `payments`, `webhooks`) is a folder in `backend/modules/` with the same files:

```text
routes      → URL, HTTP method, auth middleware (protect, restrictTo('admin'), restrictToSelfOr(...))
controller  → thin: reads the request, calls the service, maps the result, sends { status: 'success', data }
service     → business rules and database access (the code the unit tests target)
model       → model('X', schema from @beatriz/shared)
mapper      → document → DTO (what leaves the API)
type        → module-only types
```

Cross-cutting code sits around the modules:

-   `app.ts` wires the middleware in order: Helmet → CORS allow-list → static files → rate limit on `/auth` → logging → body parsing (skipped for the Stripe webhook, which needs the raw body to verify its signature) → routers → 404 → error handler.
-   `shared/middleware/errorHandler.ts` turns every error (an `AppError`, a Mongoose validation or cast error, invalid JSON, an expired JWT) into one JSON shape: `{ status: 'fail' | 'error', message }`.
-   `utils/` holds pure helpers: price and discount maths, cart validation, JWT handling, PDF generation, email.
-   `index.ts` connects to MongoDB, starts the offline-order expiry job and starts listening.

### Frontend: feature folders

`frontend/src/features/` mirrors the backend modules. Each feature has `api/queries`, `api/mutations` (one TanStack Query hook per file), `components/`, `pages/`, `context/` and `utils/`.

-   **Server state** is handled by TanStack Query: caching, refetching and invalidation after mutations. Query keys live in one file (`shared/api/queryKeys.ts`).
-   **HTTP** goes through one Axios instance (`shared/api/apiConfig.ts`). It adds the Bearer token, and on the first `401` it calls `/auth/refresh` (the refresh token is in an httpOnly cookie), then repeats the request.
-   **Purchase state**: each step of the flow reads its selection (`eventId`, `sector`, `block`, `seats`) from the URL, so the URL is the single source of truth and the back button works. The cart lives in `OrderContext` and is kept in `sessionStorage`.
-   **Routing**: React Router with a `ProtectedRoutes` wrapper. Guests are sent to the login page.
-   **UI**: shadcn/ui components (on Radix UI), Tailwind CSS and CSS Modules per component.

### Authentication

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant API as Backend
    FE->>API: POST /auth/login (or /auth/google, /auth/facebook)
    API-->>FE: accessToken (JSON) + refreshToken (httpOnly cookie)
    FE->>API: GET /events (Authorization: Bearer accessToken)
    API-->>FE: 401 (access token expired)
    FE->>API: POST /auth/refresh (cookie)
    API-->>FE: new accessToken
    FE->>API: repeats GET /events
```

On the backend, `protect` checks the token and loads the user, `restrictTo(...roles)` checks the role, and `restrictToSelfOr(...roles)` allows the owner of a resource or one of the given roles. For Google logins the backend reads the email from the Google ID token (decoded with `jwt-decode`). For Facebook logins it checks the access token against the Graph API.

### Payments and order lifecycle

```mermaid
sequenceDiagram
    participant U as User (frontend)
    participant API as Backend
    participant S as Stripe
    participant M as Email
    U->>API: POST /checkout-sessions (cart)
    API->>API: validate seats, prices and discount code
    API->>S: create Checkout session
    API-->>U: session URL
    U->>S: pays by card
    S->>API: webhook checkout.session.completed (signed)
    API->>API: create Order + Tickets, mark discount code used, clear cart
    API->>M: confirmation email with PDF tickets
    S-->>U: redirect to /success
```

An **offline** order (`POST /orders`) is saved at once as `pending`, and its tickets reserve the seats. The order then ends in one of three ways:

```text
pending ──(admin approves)──────► paid      tickets active, email with PDF sent
pending ──(admin rejects)───────► rejected  tickets removed, seats free again
pending ──(48 h, expiry job)─────► expired   tickets removed, seats free again
```

The same checkout validation (`utils/checkout.ts`) runs for both payment methods, so prices, seats and discount codes cannot be changed from the client.

### Repository layout

```text
beatriz-app/
├── backend/            # Express API
│   ├── modules/        # Domain modules (routes, controller, service, model, mapper, type)
│   ├── shared/         # Middleware (auth, errors, ObjectId validation)
│   ├── utils/          # Pure helpers (checkout, discounts, JWT, PDF, email)
│   ├── tests/          # unit/, integration/, helpers/
│   ├── app.ts          # Express app
│   ├── index.ts        # Entry point (DB connection, job, server)
│   └── swagger.ts      # OpenAPI spec
├── frontend/           # React SPA
│   ├── src/app/        # Providers, routes, layout
│   ├── src/features/   # Features mirroring the backend modules
│   ├── src/shared/     # API client, UI components, utils
│   └── tests/          # unit/, integration/, helpers/
├── shared/             # @beatriz/shared: types, schemas, enums, constants
├── ai-docs/            # Coding conventions and testing guides
├── scripts/            # Quiet Vitest reporter
└── vitest.workspace.ts # Runs the backend and frontend tests from the root
```

## Tests and Coverage

All tests use **Vitest**. The backend and the frontend each have their own config, and `vitest.workspace.ts` runs both from the root.

| Part      | Test type   | What is tested                                                                                  |  Files |   Tests |
| --------- | ----------- | ----------------------------------------------------------------------------------------------- | -----: | ------: |
| Backend   | Unit        | Services (Mongoose models mocked), utils, mappers, middleware, webhook controller, Swagger spec |     19 |     325 |
| Backend   | Integration | The real Express app through Supertest: middleware chain, routing, JSON error responses         |      1 |       6 |
| Frontend  | Unit        | Utils, the API client, TanStack Query hooks, components and pages (Testing Library + MSW)       |     30 |     179 |
| Frontend  | Integration | The whole app with the router: login and token refresh, favourites, the full ticket purchase    |      3 |      13 |
| **Total** |             |                                                                                                 | **53** | **523** |

Coverage (V8, `npm run test:coverage`, December 2026):

| Scope             |                     Lines |  Branches | Functions |
| ----------------- | ------------------------: | --------: | --------: |
| Backend           |     71.4% (1,327 / 1,858) |     96.3% |     73.8% |
| Frontend          |     81.3% (2,504 / 3,081) |     89.7% |     84.1% |
| **Whole project** | **77.6% (3,831 / 4,939)** | **92.6%** | **80.0%** |

The whole-project numbers are the sum of both reports. The business logic is fully covered: every backend service and mapper is at 100%, the backend `utils/` at 91%, and the frontend `shared/` code at 97%. The gaps are the backend controllers (15%; they only pass data between the router and the services) and a few frontend pages without tests yet (forum, profile, FAQ, the admin tab for pending orders). The `shared/` package has no tests of its own: its schemas and types are exercised through the backend and frontend tests and checked by `tsc`.

Details for each part: [`backend/README.md`](./backend/README.md#tests) and [`frontend/README.md`](./frontend/README.md#tests).

```bash
npm test                         # all tests (backend + frontend)
npm run test:coverage            # coverage reports (HTML in backend/coverage/ and frontend/coverage/)
npm run --silent test:quiet      # failures only + one summary line, e.g. "OK: 523 passed (53 files)"
npx vitest run frontend/tests/integration   # one folder (or one file; add -t "<name>" for one test)
```

## Quick Start

### Requirements

-   **Node.js** 22.18+ (the backend runs TypeScript natively)
-   **MongoDB**: a local instance or MongoDB Atlas
-   **Stripe** account (test keys) and the Stripe CLI for local webhooks

### Install and configure

```bash
npm install   # installs all three workspaces
```

`backend/.env.local` (template: `backend/.env.example`):

```env
DATABASE=mongodb://localhost:27017/beatriz
DATABASE_PASSWORD=your_password
NODE_ENV=development
PORT=3000
CLIENT_URL=http://localhost:5173
JWT_SECRET=your_jwt_secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your_refresh_secret
JWT_REFRESH_EXPIRES_IN=7d
STRIPE_SK=sk_test_...
STRIPE_ENDPOINT_SECRET=whsec_...
GOOGLE_MAIL_USERNAME=your_email@gmail.com
GOOGLE_MAIL_PASSWORD=your_app_password
```

`frontend/.env` (template: `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:3000/api/v2
VITE_ASSET_URL=http://localhost:3000
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_FACEBOOK_APP_ID=your_facebook_app_id
```

### Run

```bash
npm run dev:backend    # API on http://localhost:3000, Swagger UI on /api-docs
npm run dev:frontend   # app on http://localhost:5173

# Stripe webhooks in development
stripe login
stripe listen --forward-to localhost:3000/api/v2/webhooks/stripe
```

### Other commands

```bash
npm run --silent typecheck:quiet   # tsc for frontend + shared, errors only
npm run build:frontend             # production build of the frontend
npm run format                     # Prettier (format:check to only check)
cd backend && npm run lint         # ESLint (same in frontend/)
```

## Screenshots

### Events

|                                        Home page                                        |                                Event details                                 |
| :-------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
| <img src="screenshots/01-home.jpg" width="420" alt="Home page with the list of events"> | <img src="screenshots/02-event-details.jpg" width="420" alt="Event details"> |

### Buying tickets

|                                       1. Choose a sector                                       |                                     2. Sector A selected                                      |
| :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------: |
| <img src="screenshots/03-checkout-choose-sector.jpg" width="420" alt="Choosing a hall sector"> | <img src="screenshots/04-checkout-sector-a-selected.jpg" width="420" alt="Sector A selected"> |

|                                   3. Choose a zone                                    |                                      4. Blue zone selected                                      |
| :-----------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------: |
| <img src="screenshots/05-checkout-choose-zone.jpg" width="420" alt="Choosing a zone"> | <img src="screenshots/06-checkout-blue-zone-selected.jpg" width="420" alt="Blue zone selected"> |

|                                    5. Choose seats                                    |                                      6. Seats 1 and 2 selected                                      |
| :-----------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
| <img src="screenshots/07-checkout-choose-seats.jpg" width="420" alt="Choosing seats"> | <img src="screenshots/08-checkout-seats-1-2-selected.jpg" width="420" alt="Seats 1 and 2 selected"> |

|                                         7. Go to tickets                                          |                                       8. Choose ticket types                                        |
| :-----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
| <img src="screenshots/09-checkout-go-to-tickets.jpg" width="420" alt="Going to ticket selection"> | <img src="screenshots/10-checkout-choose-ticket-types.jpg" width="420" alt="Choosing ticket types"> |

|                                   9. Order summary                                    |     |
| :-----------------------------------------------------------------------------------: | :-: |
| <img src="screenshots/11-checkout-order-summary.jpg" width="420" alt="Order summary"> |     |

### User account

|                                  Favourites                                  |                                  Tickets                                   |
| :--------------------------------------------------------------------------: | :------------------------------------------------------------------------: |
| <img src="screenshots/12-favourites.jpg" width="420" alt="Favourite events"> | <img src="screenshots/13-tickets.jpg" width="420" alt="Purchased tickets"> |

|                                Order history                                 |     |
| :--------------------------------------------------------------------------: | :-: |
| <img src="screenshots/14-order-history.jpg" width="420" alt="Order history"> |     |

---

More in each workspace's README: [`backend/`](./backend/README.md) (endpoints, payment flow, tools), [`frontend/`](./frontend/README.md) (the purchase flow step by step, tools) and [`shared/`](./shared/README.md) (types and schemas).
