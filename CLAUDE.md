# CLAUDE.md

Beatriz App is an event ticket booking app: users browse events, pick a hall sector, zone and seats, apply discount codes and pay online (Stripe) or offline (bank transfer), then get PDF tickets by email. Each event also has a forum, and workers/admins confirm offline payments in the admin panel. It is a TypeScript monorepo with an Express + Mongoose API, a React 18 + Vite client and a shared package with types and schemas.

**Package manager: npm** (npm workspaces, Node 22.18+). Commands for installing, running and testing are in [README.md](README.md).

## Structure

```
backend/
├── modules/      # domain modules (auth, events, orders, payments, …)
├── shared/       # middleware, database helpers, types
├── utils/        # helpers (checkout, discounts, email, PDF, …)
└── tests/        # unit tests + helpers
frontend/
├── src/app/      # providers, routes, layout
├── src/features/ # features mirroring the backend modules
├── src/shared/   # API client, UI components, utils
└── tests/        # unit + integration tests, helpers
shared/           # @beatriz/shared: types, Mongoose schemas, enums, constants
ai-docs/          # conventions and testing guides (below)
```

## Conventions

-   Backend: [ai-docs/backend-conventions.md](ai-docs/backend-conventions.md) (modules, errors, auth, payments, the `shared/` package)
-   Frontend: [ai-docs/frontend-conventions.md](ai-docs/frontend-conventions.md) (features, API hooks, state, styling)

## Testing

-   Backend: [ai-docs/backend-testing.md](ai-docs/backend-testing.md)
-   Frontend: [ai-docs/frontend-testing.md](ai-docs/frontend-testing.md)

When running checks yourself, use the `:quiet` scripts described there (`npm run --silent test:quiet`, `npm run --silent typecheck:quiet`).

## Files to avoid reading

`**/package-lock.json`, `coverage/`, `node_modules/`, `.tsc.log`, `backend/public/images/`, `screenshots/`.
