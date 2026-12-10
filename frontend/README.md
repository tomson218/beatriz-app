# Frontend — React App

A single-page app built with React 18, TypeScript and Vite for browsing events and booking tickets. It talks to the [backend API](../backend/README.md) only through one Axios client, and takes its data shapes from `@beatriz/shared`. The UI is in Polish.

How the frontend fits into the whole app is described in the [main README](../README.md#architecture).

## Features

-   **Login and sign-up** with email and password, Google or Facebook; protected routes send guests to the login page
-   **Silent token refresh**: on a `401` the API client gets a new access token from the refresh-token cookie and repeats the request
-   **Event list** with client-side filters: name, date, category, star, price range, numbered seats or not
-   **Event details**, **favourite events** (toggle from the list, the details page or the favourites page) and an **event forum**
-   **Step-by-step ticket purchase**: hall sector → zone (block) → seats (only for events with numbered seats) → ticket types → summary; each step keeps its selection in the URL
-   **Seat map** with free / selected / taken seats loaded from the API
-   **Ticket types** (normal, child, VIP); for events without numbered seats, a ticket counter split by type, with a check that the numbers add up
-   **Discount codes** applied on the summary page, with messages for expired, used and invalid codes
-   **Payment**: online through Stripe Checkout, or offline (bank transfer) with a 48-hour countdown in the order history
-   **My tickets** (upcoming / all) with a QR code on each ticket, and the **order history** with order statuses
-   **User profile** and editing your own details
-   **Admin panel** (shown to admins in the navbar): add an event (image, sectors and prices per ticket type), and approve or reject pending offline payments
-   **FAQ chatbot** on every page: a Google Dialogflow agent answers common questions in a chat window (see [FAQ chatbot](#faq-chatbot-dialogflow))
-   **FAQ** page with the common questions as an accordion, toast notifications, loading and error states

## Tools

### Core

| Tool                 | Version | Used for                                                 |
| -------------------- | ------- | -------------------------------------------------------- |
| React + React DOM    | 18.3    | UI                                                       |
| TypeScript           | 5.9     | Types (`tsc` runs before every build)                    |
| Vite                 | 5.4     | Dev server, production build, env variables (`VITE_*`)   |
| @vitejs/plugin-react | 4.7     | JSX and Fast Refresh in Vite                             |
| `@beatriz/shared`    | local   | Types, DTOs, enums and constants shared with the backend |

### Routing, data and forms

| Tool             | Version | Used for                                                                                  |
| ---------------- | ------- | ----------------------------------------------------------------------------------------- |
| React Router DOM | 6.30    | Routes (`createBrowserRouter`), protected routes, URL search params for the purchase flow |
| TanStack Query   | 5.107   | Server state: queries, mutations, caching, invalidation                                   |
| Axios            | 1.21    | HTTP client with interceptors (Bearer token, refresh on `401`)                            |
| React Hook Form  | 7.92    | Forms with validation (login, sign-up, editing your details)                              |
| React Context    | —       | `OrderContext`: the cart and the total price                                              |
| sessionStorage   | —       | Access token, user id, the cart (`ORDERS`) and the discount code                          |

### UI and styling

| Tool                      | Version    | Used for                                                                                               |
| ------------------------- | ---------- | ------------------------------------------------------------------------------------------------------ |
| Tailwind CSS              | 3.4        | Utility classes and theme colours (CSS variables)                                                      |
| tailwindcss-animate       | 1.0        | Animations for the shadcn/ui components                                                                |
| shadcn/ui                 | —          | Generated components in `shared/components/ui` (Accordion, Button, Card, Dialog, Input, Label, Select) |
| Radix UI                  | 1.x–2.x    | Accessible primitives under shadcn/ui (accordion, dialog, label, select, slot, icons)                  |
| class-variance-authority  | 0.7        | Component variants (e.g. Button)                                                                       |
| clsx + tailwind-merge     | 2.1 / 2.6  | The `cn()` helper that merges class names                                                              |
| lucide-react              | 0.452      | Icons in the shadcn Select                                                                             |
| CSS Modules               | —          | Per-component styles (`*.module.css`)                                                                  |
| PostCSS + Autoprefixer    | 8.5 / 10.6 | CSS pipeline; a local plugin puts Tailwind in a cascade layer so module styles win                     |
| react-hot-toast           | 2.6        | Toast notifications                                                                                    |
| react-qr-code             | 2.2        | QR codes on tickets                                                                                    |
| react-loader-spinner      | 6.1        | Loading spinner                                                                                        |
| Ant Design (`Result`)     | 5.29       | Result screens (payment success / cancel, 404)                                                         |
| MUI (`Divider`) + Emotion | 6.5        | Divider in the login layout (Emotion is MUI's styling engine)                                          |
| NextUI (`Divider`)        | 2.2        | Divider in forum posts                                                                                 |

### Social login and FAQ chatbot

| Tool                              | Version | Used for                                                             |
| --------------------------------- | ------- | -------------------------------------------------------------------- |
| @react-oauth/google               | 0.12    | Sign in with Google                                                  |
| @greatsumini/react-facebook-login | 3.4     | Sign in with Facebook                                                |
| Dialogflow Messenger              | —       | FAQ chatbot widget (Google Dialogflow agent), loaded in `index.html` |

### Testing

| Tool                         | Version | Used for                                                                  |
| ---------------------------- | ------- | ------------------------------------------------------------------------- |
| Vitest                       | 2.1     | Test runner (shares the Vite config)                                      |
| @vitest/coverage-v8          | 2.1     | Coverage (text, HTML and lcov reports)                                    |
| jsdom                        | 25.0    | Browser environment for the tests                                         |
| Testing Library (React, DOM) | 16.3    | Rendering components and pages, queries by role and text                  |
| @testing-library/user-event  | 14.6    | Simulating clicks and typing                                              |
| @testing-library/jest-dom    | 6.9     | DOM matchers (`toBeInTheDocument`, `toBeDisabled`, …)                     |
| MSW (Mock Service Worker)    | 2.15    | Mocking the API at the network level; an unhandled request fails the test |

### Code quality

| Tool                                                   | Version | Used for                                  |
| ------------------------------------------------------ | ------- | ----------------------------------------- |
| ESLint + @typescript-eslint                            | 8.57    | Linting (`npm run lint`)                  |
| eslint-plugin-react-hooks, eslint-plugin-react-refresh | —       | Rules of hooks, Fast Refresh-safe exports |
| Prettier                                               | 3.3     | Formatting (root config)                  |

Unused files, exports and dependencies are checked with [Knip](https://knip.dev) from the project root (`npm run knip`, config in `knip.json`).

## Quick Start

### Requirements

-   **Node.js** 22.18+ (the same as the backend)
-   **Backend**: a running API server (see [`backend/README.md`](../backend/README.md))

### Installation

From the project root:

```bash
npm install
```

### Configuration

Create `frontend/.env` (template: `frontend/.env.example`):

```env
VITE_API_URL=http://localhost:3000/api/v2
VITE_ASSET_URL=http://localhost:3000        # where event images are served from
VITE_GOOGLE_CLIENT_ID=your_google_client_id
VITE_FACEBOOK_APP_ID=your_facebook_app_id
```

### Running

```bash
# From the project root
npm run dev:frontend

# Or from frontend/
npm run dev
```

The app is available at `http://localhost:5173`.

### Production build

```bash
npm run build                  # tsc && vite build → dist/
npm run --silent build:quiet   # the same, warnings and errors only
npm run preview                # serve the build locally
```

## Architecture

-   **Feature folders**: `src/features/` mirrors the backend modules. Each feature can have `api/queries`, `api/mutations` (one TanStack Query hook per file), `components/`, `pages/`, `context/` and `utils/`.
-   **API layer**: every request goes through the Axios instance in `shared/api/apiConfig.ts`. Query keys live in `shared/api/queryKeys.ts`; the order mutations (offline order, approve / reject) invalidate the order queries.
-   **State**: server data lives in TanStack Query; the cart lives in `OrderContext` (kept in sessionStorage); the purchase steps read `eventId`, `sector`, `block` and `seats` from the URL, so the URL is the single source of truth.
-   **Session**: `features/auth/utils/session.ts` (`getUserId`, `isLoggedIn`, `saveSession`) reads sessionStorage fresh on every call.
-   **Styling**: CSS Modules per component, Tailwind and shadcn/ui. Files in `shared/components/ui/` are generated by shadcn and are not edited by hand.

Conventions: [`ai-docs/frontend-conventions.md`](../ai-docs/frontend-conventions.md).

## FAQ chatbot (Dialogflow)

The app has two places with answers to common questions:

-   **Chatbot**: an agent built in [Google Dialogflow](https://cloud.google.com/dialogflow) answers questions in Polish in a chat window. The window is a floating button in the bottom-right corner of every page.
-   **FAQ page** (`/faq`): a fixed list of questions and answers (`FAQ_ITEMS` from `@beatriz/shared/constants/faq`), shown as an accordion.

The chatbot is added in `index.html` with **Dialogflow Messenger**, Google's ready-made chat widget, so it needs no React code and no backend endpoint:

-   the `bootstrap.js` script from `gstatic.com` registers the `<df-messenger>` element;
-   `<df-messenger>` sets the agent (`agent-id`), the window title (`chat-title`) and the language (`language-code="pl"`);
-   the `--df-messenger-*` CSS variables in `index.html` set the widget colours.

The questions and answers themselves (intents and training phrases) live in the Dialogflow agent in the Google Cloud console, not in this repository. To use a different agent, change `agent-id` in `index.html`.

## Structure

```text
frontend/src/
├── app/                # App bootstrap
│   ├── App.tsx         # Providers
│   ├── Router.tsx      # Router
│   ├── routes.tsx      # Route list
│   ├── layout/         # Navbar and LayoutWrapper
│   └── pages/          # Error404
├── features/           # App features (counterparts of the backend modules)
│   ├── auth/           # Login, sign-up, social login, route protection, session helpers
│   ├── users/          # Profile and editing your own details
│   ├── events/         # Event list, filters, details, favourites, adding events
│   ├── orders/         # Cart, summary, payment result, order history, pending orders, OrderContext
│   ├── tickets/        # Hall, sectors, zones, seats, ticket types, my tickets
│   ├── posts/          # Event forum
│   ├── discountCodes/  # Discount code form
│   ├── admin/          # Admin panel
│   └── faq/            # Questions and answers
├── shared/             # Feature-independent code
│   ├── api/            # HTTP client and query keys
│   ├── components/     # ui (shadcn), libs (Loader, StatusResult), Form, FormInput, FormButton, ErrorDialog
│   ├── lib/            # The cn() helper
│   ├── types/          # Shared types
│   └── utils/          # sessionStorage, dates, API responses
└── assets/             # Images and icons

frontend/tests/
├── setup.ts            # jest-dom, MSW server, browser API stubs
├── helpers/            # render, renderQueryHook, MSW server
└── unit/               # Unit tests, mirroring src/
```

## Routing

```text
/                        → Login
/register                → Sign-up
/home                    → Event list
/event-details/:eventId  → Event details
/forum/:eventId          → Event forum
/favourite               → Favourite events
/hall?eventId=           → Hall sector selection
/blocks?...&sector=      → Zone (block) selection
/seats?...&block=        → Seat selection (events with numbered seats)
/ticket-choice?...       → Ticket type selection
/summary?eventId=        → Order summary, discount code, payment
/success, /cancel        → Stripe payment result
/user-orders             → Order history (offline orders with a countdown)
/tickets                 → My tickets
/user-profile            → Profile
/update-userdetails      → Edit your details
/admin-panel             → Admin panel (link shown to admins)
/faq                     → FAQ
/blad                    → Error page
*                        → redirects to /
```

## Tests

```bash
# From frontend/
npm test                      # watch mode
npx vitest run                # single run
npm run test:coverage         # with coverage (HTML in coverage/index.html)
npm run --silent test:quiet   # failures only + a summary line
```

| Type      | Location                                 | What is tested                                                                                                                  |  Files |   Tests |
| --------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -----: | ------: |
| Unit      | `tests/unit/**/utils/`                   | Pure functions: event filters, seats, sectors, ticket naming, order helpers, dates, sessionStorage                              |     11 |      88 |
| Unit      | `tests/unit/**/api/`                     | The Axios client (Bearer token, refresh after a `401`) and the TanStack Query hooks against MSW                                 |     12 |      59 |
| Unit      | `tests/unit/**/pages/`, `**/components/` | Pages and components rendered with all providers: Login, ProtectedRoutes, AddEvent, DiscountCodeForm, Hall, Seats, OrderSummary |      7 |      32 |
| **Total** |                                          |                                                                                                                                 | **30** | **179** |

All tests are unit tests; there are no integration or end-to-end tests. Helpers live in `tests/helpers/`: `render` (one component or page with all providers), `renderQueryHook` (one TanStack Query hook) and the MSW `server`. Each test registers its own handlers, and an unhandled request fails the test, so no backend is needed. Environment variables for tests live in `.env.test` (fake values, committed). Each test computes a `result` and compares it with an `expected` value. Testing guide: [`ai-docs/frontend-testing.md`](../ai-docs/frontend-testing.md).

### Coverage

Results of `npm run test:coverage` (December 2026, 179 tests). `main.tsx` and the generated shadcn components in `shared/components/ui` are excluded.

| Area                     |     Lines | Notes                                                                                                |
| ------------------------ | --------: | ---------------------------------------------------------------------------------------------------- |
| **Total**                | **49.6%** | 1,527 / 3,081 lines; branches 84.9%, functions 76.0%                                                 |
| `features/discountCodes` |      100% | Form and API hook                                                                                    |
| `shared/`                |       88% | API client (token, refresh after a `401`), query keys, utils                                         |
| `features/auth`          |       79% | Login, protected routes, API hooks, utils; `Register` not tested yet                                 |
| `features/orders`        |       45% | Summary, context, API hooks, utils; order history, payment result and `PendingOrders` not tested yet |
| `features/tickets`       |       45% | Hall, seats, API hooks, utils; `Blocks`, `TicketChoice`, `Tickets` not tested yet                    |
| `features/events`        |       45% | Adding events, API hooks, utils; `Home`, `EventDetails`, favourites page not tested yet              |
| `features/posts`         |       33% | API hooks and utils; the `Forum` page not tested yet                                                 |
| `features/users`         |       25% | API hooks; the profile pages not tested yet                                                          |
| `app/`, `admin`, `faq`   |        0% | Router, navbar, layout and simple pages; not unit tested                                             |

## Ticket Purchase Process — Step by Step

### 1. Event list — `/home`

`Home.tsx` loads the events with `useGetAllEventsQuery()` and shows them as `EventCard` cards (image, name, stars, date and time, and Details / Forum / Favourite buttons). `EventFilters` filters them on the client by date, name, category, star, price range and whether numbered seats are required.

### 2. Event details — `/event-details/:eventId`

`EventDetails.tsx` (`useGetEventByIdQuery`) shows the image, the description, the lowest price ("Bilety już od: X PLN"), the favourite and forum buttons, and **"Wybierz sektor hali"** (Choose a hall sector) → `/hall?eventId=...`.

### 3. Hall sector — `/hall?eventId=...`

`Hall.tsx` draws the hall with the sectors from the `SECTORS` enum. Sectors that the event does not use are disabled. The chosen sector goes into the URL (`&sector=...`). **"Wybierz strefę"** (Choose a zone) → `/blocks`; without a sector, a warning dialog is shown.

### 4. Zone (block) — `/blocks?eventId=...&sector=...`

`Blocks.tsx` shows four zones: blue, green, yellow and black. The chosen block goes into the URL. If the event has numbered seats (`seatRequired`), the next step is `/seats`; otherwise it is `/ticket-choice`.

### 5. Seats (optional) — `/seats?eventId=...&sector=...&block=...`

`Seats.tsx` loads the taken seats (`useGetOccupiedSeatsQuery`) and shows a grid of 100 seats: free, selected and taken. The selected seats go into the URL (`&seats=1,5,12`). Without a seat, a warning dialog is shown.

### 6. Ticket types — `/ticket-choice?...`

`TicketChoice.tsx` has two modes:

-   **With seats**: each seat gets a ticket type selector (normal, child, VIP), and the price in `OrderContext` follows the type.
-   **Without seats**: `OrderWithoutSeats` has a counter for the total number of tickets and a counter per type; the summary is blocked until the numbers add up.

The cart (`CartTicket[]`) is kept in sessionStorage as `ORDERS`. **"Przejdź do podsumowania"** (Go to summary) → `/summary?eventId=...`.

### 7. Summary — `/summary?eventId=...`

`OrderSummary.tsx` lists the tickets (read-only), the `DiscountCodeForm` and the `TotalAmount`.

**Discount code**: `useApplyDiscountCodeMutation()` → `POST /discount-codes/apply`. The backend returns the percentage. The frontend lowers every ticket price, updates the total and saves the code in sessionStorage. Errors: `400` (expired, or order value too low), `409` (already used), `404` (invalid).

### 8. Payment

-   **"Zapłać teraz"** (Pay now): `useCreateCheckoutSessionMutation()` → `POST /checkout-sessions`. The backend validates the cart, saves it on the user and returns a Stripe Checkout URL, and the browser goes there. After payment Stripe redirects to `/success` (or `/cancel`). The order, the tickets, the PDF and the email are created by the Stripe webhook on the backend.
-   **"Zapłać offline"** (Pay offline): `useCreateOfflineOrderMutation()` → `POST /orders`. The order is saved as `pending`, and the user goes to `/user-orders`, where a countdown shows the time left (48 hours) to pay by bank transfer. An admin then approves or rejects the payment in the admin panel.

### 9. My tickets — `/tickets`

`Tickets.tsx` (`useGetTicketsByUserQuery`) shows the purchased tickets with the event, the type, the price, the sector, the zone, the seat and a QR code. Filters: **"Nadchodzące"** (Upcoming) and **"Wszystkie"** (All).

### The full journey

```text
1.  /home                          → browse and filter events
2.  /event-details/:eventId        → details, "Choose a hall sector"
3.  /hall?eventId=...              → pick a sector
4.  /blocks?...&sector=...         → pick a zone
5.  /seats?...&block=...           → (numbered seats only) pick seats
6.  /ticket-choice?...             → pick ticket types
7.  /summary?eventId=...           → discount code, pay online or offline
8.  Stripe Checkout → /success     (online)  |  /user-orders with a countdown (offline)
9.  /tickets                       → purchased tickets with QR codes
```
