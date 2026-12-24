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
-   **FAQ chatbot**: a Google Dialogflow agent answers common questions in a chat window on every page (Dialogflow Messenger)
-   FAQ page with the most common questions as an accordion; the UI is in Polish

## Main Tools

| Area         | Tools                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Language     | TypeScript 5 (backend run natively by Node.js 22.18+, with no build step)                                     |
| Backend      | Express 4, Mongoose 8 / MongoDB, JSON Web Tokens, Swagger (OpenAPI)                                           |
| Frontend     | React 18, Vite 5, React Router 6, TanStack Query 5, React Hook Form, Axios                                    |
| UI           | Tailwind CSS 3, shadcn/ui (Radix UI), CSS Modules                                                             |
| Integrations | Stripe Checkout and webhooks, Google and Facebook login, Nodemailer (Gmail), PDFKit, Dialogflow (FAQ chatbot) |
| Testing      | Vitest 2 (unit tests), Testing Library, MSW 2, V8 coverage                                                    |
| Code quality | ESLint, Prettier, `tsc` type checks, Knip (unused files and dependencies)                                     |
| Repository   | npm workspaces (`backend`, `frontend`, `shared`)                                                              |

Full lists, with versions and what each tool is used for: [`backend/README.md`](./backend/README.md#tools) and [`frontend/README.md`](./frontend/README.md#tools).

## Architecture

### System overview

```mermaid
flowchart TB
    subgraph CLIENT["🖥️ Browser"]
        FE["<b>React SPA</b><br/>React Router · TanStack Query · Axios"]
    end

    subgraph API["⚙️ Node.js API · Express"]
        direction LR
        MW["<b>Middleware</b><br/>helmet · CORS · rate limit<br/>protect · restrictTo"]
        MOD["<b>Domain modules</b><br/>routes → controller →<br/>service → model"]
        JOB["<b>Unpaid-order cleanup</b><br/>runs every 60 min: offline orders<br/>unpaid after 48 h → expired,<br/>their seats freed"]
        MW --> MOD
    end

    SH{{"📦 <b>@beatriz/shared</b><br/>types · schemas · enums"}}

    subgraph INFRA["Data and external services"]
        direction LR
        DB[("🗄️ MongoDB")]
        STRIPE["💳 Stripe Checkout"]
        MAIL["✉️ Gmail SMTP"]
        OAUTH["🔑 Google / Facebook"]
        DF["💬 Dialogflow<br/>FAQ chatbot"]
    end

    FE == "REST /api/v2 · JSON · Bearer JWT" ==> MW
    SH -. "same types" .- FE
    SH -. "same types" .- MOD
    MOD -- Mongoose --> DB
    JOB -- "expire orders" --> DB
    MOD <-- "checkout session · signed webhook" --> STRIPE
    MOD -- "email + PDF tickets" --> MAIL
    MOD -- "verify login" --> OAUTH
    FE -. "chat widget" .-> DF

    classDef client fill:#dbeafe,stroke:#2563eb,color:#1e3a8a,stroke-width:2px
    classDef api fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef shared fill:#fef9c3,stroke:#ca8a04,color:#713f12,stroke-width:2px
    classDef data fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    classDef ext fill:#ffe4e6,stroke:#e11d48,color:#881337,stroke-width:2px
    class FE client
    class MW,MOD,JOB api
    class SH shared
    class DB data
    class STRIPE,MAIL,OAUTH,DF ext
    style CLIENT fill:transparent,stroke:#2563eb,stroke-dasharray:4 4
    style API fill:transparent,stroke:#16a34a,stroke-dasharray:4 4
    style INFRA fill:transparent,stroke:#94a3b8,stroke-dasharray:4 4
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

```mermaid
flowchart LR
    REQ(["HTTP<br/>request"]) --> R["<b>routes</b><br/>URL · method<br/>protect · restrictTo"]
    R --> C["<b>controller</b><br/>reads the request<br/>sends the response"]
    C --> S["<b>service</b><br/>business rules<br/>database access"]
    S --> M["<b>model</b><br/>schema from<br/>@beatriz/shared"]
    M --> DB[("MongoDB")]
    C --> MAP["<b>mapper</b><br/>document → DTO"]
    MAP --> RES(["{ status: 'success',<br/>data }"])

    classDef layer fill:#dcfce7,stroke:#16a34a,color:#14532d,stroke-width:2px
    classDef edge fill:#f1f5f9,stroke:#64748b,color:#0f172a
    classDef data fill:#ede9fe,stroke:#7c3aed,color:#4c1d95,stroke-width:2px
    class R,C,S,M,MAP layer
    class REQ,RES edge
    class DB data
```

| File         | Role                                                                                     |
| ------------ | ---------------------------------------------------------------------------------------- |
| `routes`     | URL, HTTP method, auth middleware (`protect`, `restrictTo('admin')`, `restrictToSelfOr`) |
| `controller` | Thin: reads the request, calls the service, maps the result, sends the response          |
| `service`    | Business rules and database access (the code the unit tests target)                      |
| `model`      | `model('X', schema)` with the schema from `@beatriz/shared`                              |
| `mapper`     | Document → DTO (what leaves the API)                                                     |
| `type`       | Module-only types                                                                        |

Cross-cutting code sits around the modules:

-   `app.ts` wires the middleware in order: Helmet → CORS allow-list → static files → rate limit on `/auth` → logging → body parsing (skipped for the Stripe webhook, which needs the raw body to verify its signature) → routers → 404 → error handler.
-   `shared/middleware/errorHandler.ts` turns every error (an `AppError`, a Mongoose validation or cast error, invalid JSON, an expired JWT) into one JSON shape: `{ status: 'fail' | 'error', message }`.
-   `utils/` holds pure helpers: price and discount maths, cart validation, JWT handling, PDF generation, email.
-   `index.ts` connects to MongoDB, starts the unpaid-order cleanup and starts listening. The cleanup (`modules/orders/orders.job.ts`) is a timer that runs at start-up and then every 60 minutes: it finds offline (bank transfer) orders that are still `pending` 48 hours after they were placed, marks them `expired` and deletes their tickets, so the reserved seats can be booked again.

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
    autonumber
    actor U as User
    participant FE as Frontend (Axios)
    participant API as Backend
    U->>FE: email + password (or Google / Facebook)
    FE->>API: POST /auth/login
    API-->>FE: accessToken (JSON) + refreshToken (httpOnly cookie)
    Note over FE: accessToken kept in sessionStorage
    FE->>API: GET /events · Authorization: Bearer accessToken
    API-->>FE: 200 events
    rect rgba(250, 204, 21, 0.15)
        Note over FE,API: later, when the access token has expired
        FE->>API: GET /events
        API-->>FE: 401
        FE->>API: POST /auth/refresh (cookie)
        API-->>FE: new accessToken
        FE->>API: GET /events (repeated once)
        API-->>FE: 200 events
    end
```

On the backend, `protect` checks the token and loads the user, `restrictTo(...roles)` checks the role, and `restrictToSelfOr(...roles)` allows the owner of a resource or one of the given roles. For Google logins the backend verifies the signature and audience of the Google ID token (`google-auth-library`) before it reads the email. For Facebook logins it checks with the Graph API that the access token was issued for this app, and reads the profile from Facebook, not from the browser.

### Payments and order lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant FE as Frontend
    participant API as Backend
    participant S as Stripe
    participant M as Gmail
    U->>FE: "Zapłać teraz" (Pay now)
    FE->>API: POST /checkout-sessions (cart)
    Note right of API: validate seats, prices,<br/>discount code
    API->>S: create Checkout session
    API-->>FE: session URL
    FE->>S: redirect
    U->>S: pays by card
    rect rgba(34, 197, 94, 0.12)
        Note over S,API: finalised on the server, signature checked
        S->>API: webhook checkout.session.completed
        Note right of API: create Order + Tickets<br/>mark code used · clear cart
        API->>M: confirmation email with PDF tickets
    end
    S-->>FE: redirect to /success
```

An **offline** order (`POST /orders`) is saved at once as `pending`, and its tickets reserve the seats. It then ends in one of three states:

```mermaid
stateDiagram-v2
    direction LR
    [*] --> pending: POST /orders, seats reserved
    pending --> paid: admin approves
    pending --> rejected: admin rejects
    pending --> expired: unpaid after 48 h (cleanup timer)
    paid --> [*]: tickets active, email with PDF
    rejected --> [*]: tickets removed
    expired --> [*]: tickets removed

    classDef wait fill:#fef9c3,stroke:#ca8a04,color:#713f12
    classDef ok fill:#dcfce7,stroke:#16a34a,color:#14532d
    classDef bad fill:#ffe4e6,stroke:#e11d48,color:#881337
    class pending wait
    class paid ok
    class rejected,expired bad
```

The same checkout validation (`utils/checkout.ts`) runs for both payment methods, so prices, seats and discount codes cannot be changed from the client.

### Repository layout

```text
beatriz-app/
├── backend/            # Express API
│   ├── modules/        # Domain modules (routes, controller, service, model, mapper, type)
│   ├── shared/         # Middleware (auth, errors, ObjectId validation)
│   ├── utils/          # Pure helpers (checkout, discounts, JWT, PDF, email)
│   ├── tests/          # unit/, helpers/
│   ├── app.ts          # Express app
│   ├── index.ts        # Entry point (DB connection, job, server)
│   └── swagger.ts      # OpenAPI spec
├── frontend/           # React SPA
│   ├── src/app/        # Providers, routes, layout
│   ├── src/features/   # Features mirroring the backend modules
│   ├── src/shared/     # API client, UI components, utils
│   └── tests/          # unit/, helpers/
├── shared/             # @beatriz/shared: types, schemas, enums, constants
├── ai-docs/            # Coding conventions and testing guides
├── scripts/            # Quiet Vitest reporter
├── knip.json           # Knip config (unused files, exports and dependencies)
└── vitest.workspace.ts # Runs the backend and frontend tests from the root
```

## Tests and Coverage

The project has **unit tests only**, all on **Vitest**. The backend and the frontend each have their own config, and `vitest.workspace.ts` runs both from the root. No test needs a database, a running server or network access: Mongoose models, Stripe and email are mocked on the backend, and the API is mocked with MSW on the frontend.

| Part      | What is tested                                                                                                 |  Files |   Tests |
| --------- | -------------------------------------------------------------------------------------------------------------- | -----: | ------: |
| Backend   | Services (Mongoose models mocked), utils, mappers, the error handler, the webhook controller, the Swagger spec |     20 |     331 |
| Frontend  | Utils, the API client, TanStack Query hooks, components and pages (Testing Library + user-event + MSW)         |     31 |     184 |
| **Total** |                                                                                                                | **51** | **515** |

Coverage (V8, `npm run test:coverage`, December 2026):

| Scope             |                     Lines |  Branches | Functions |
| ----------------- | ------------------------: | --------: | --------: |
| Backend           |     56.5% (1,067 / 1,888) |     90.7% |     79.9% |
| Frontend          |     50.9% (1,614 / 3,169) |     85.1% |     76.3% |
| **Whole project** | **53.0% (2,681 / 5,057)** | **88.0%** | **77.7%** |

The whole-project numbers are the sum of both reports. The business logic is fully covered: every backend service and mapper is at 100%, and so are the price, discount, checkout, JWT and PDF helpers; the frontend `shared/` code (API client, utils) is at 88% and the discount code feature at 100%. The low line numbers come from code that only wiring or a browser reaches: on the backend the Express controllers, routes and `app.ts`; on the frontend the pages that have no unit tests yet (forum, profile, FAQ, admin panel) and the router and layout. The `shared/` package has no tests of its own: its schemas and types are exercised through the backend and frontend tests and checked by `tsc`.

Details for each part: [`backend/README.md`](./backend/README.md#tests) and [`frontend/README.md`](./frontend/README.md#tests).

```bash
npm test                         # all tests (backend + frontend)
npm run test:coverage            # coverage reports (HTML in backend/coverage/ and frontend/coverage/)
npm run --silent test:quiet      # failures only + one summary line, e.g. "OK: 515 passed (51 files)"
npx vitest run frontend/tests/unit/features/orders   # one folder (or one file; add -t "<name>" for one test)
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
GOOGLE_CLIENT_ID=your_google_client_id
FACEBOOK_APP_ID=your_facebook_app_id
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
npm run knip                       # Knip: unused files, exports and dependencies
```

## Screenshots

### Sign in

|                                              Login                                               |                                Sign-up                                 |
| :----------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------: |
| <img src="screenshots/01-login.jpg" width="420" alt="Login page with Google and Facebook login"> | <img src="screenshots/02-register.jpg" width="420" alt="Sign-up page"> |

### Events

|                                        Home page                                        |                                Event details                                 |
| :-------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
| <img src="screenshots/03-home.jpg" width="420" alt="Home page with the list of events"> | <img src="screenshots/04-event-details.jpg" width="420" alt="Event details"> |

|                                       Event forum                                        |     |
| :--------------------------------------------------------------------------------------: | :-: |
| <img src="screenshots/05-forum.jpg" width="420" alt="Event forum with posts from users"> |     |

### Buying tickets

|                                       1. Choose a sector                                       |                                     2. Sector A selected                                      |
| :--------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------: |
| <img src="screenshots/06-checkout-choose-sector.jpg" width="420" alt="Choosing a hall sector"> | <img src="screenshots/07-checkout-sector-a-selected.jpg" width="420" alt="Sector A selected"> |

|                                   3. Choose a zone                                    |                                      4. Blue zone selected                                      |
| :-----------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------: |
| <img src="screenshots/08-checkout-choose-zone.jpg" width="420" alt="Choosing a zone"> | <img src="screenshots/09-checkout-blue-zone-selected.jpg" width="420" alt="Blue zone selected"> |

|                                    5. Choose seats                                    |                                      6. Seats 1 and 2 selected                                      |
| :-----------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
| <img src="screenshots/10-checkout-choose-seats.jpg" width="420" alt="Choosing seats"> | <img src="screenshots/11-checkout-seats-1-2-selected.jpg" width="420" alt="Seats 1 and 2 selected"> |

|                                         7. Go to tickets                                          |                                       8. Choose ticket types                                        |
| :-----------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------: |
| <img src="screenshots/12-checkout-go-to-tickets.jpg" width="420" alt="Going to ticket selection"> | <img src="screenshots/13-checkout-choose-ticket-types.jpg" width="420" alt="Choosing ticket types"> |

|                                   9. Order summary                                    |     |
| :-----------------------------------------------------------------------------------: | :-: |
| <img src="screenshots/14-checkout-order-summary.jpg" width="420" alt="Order summary"> |     |

### User account

|                                  Favourites                                  |                                  Tickets                                   |
| :--------------------------------------------------------------------------: | :------------------------------------------------------------------------: |
| <img src="screenshots/15-favourites.jpg" width="420" alt="Favourite events"> | <img src="screenshots/16-tickets.jpg" width="420" alt="Purchased tickets"> |

|                                              Ticket details with QR code                                               |                                Order history                                 |
| :--------------------------------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------: |
| <img src="screenshots/17-ticket-qr-code.jpg" width="420" alt="Ticket details window with the seat, price and QR code"> | <img src="screenshots/18-order-history.jpg" width="420" alt="Order history"> |

|                                User profile                                |     |
| :------------------------------------------------------------------------: | :-: |
| <img src="screenshots/19-user-profile.jpg" width="420" alt="User profile"> |     |

### Administration

|                                                        Offline payments (admin panel)                                                         |     |
| :-------------------------------------------------------------------------------------------------------------------------------------------: | :-: |
| <img src="screenshots/20-admin-offline-payments.jpg" width="420" alt="Admin panel with a pending offline order and approve / reject buttons"> |     |

---

More in each workspace's README: [`backend/`](./backend/README.md) (endpoints, payment flow, tools), [`frontend/`](./frontend/README.md) (the purchase flow step by step, tools) and [`shared/`](./shared/README.md) (types and schemas).
