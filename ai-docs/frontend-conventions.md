# Frontend conventions

React 18 + Vite + TypeScript in `frontend/src/`. Import alias `@` → `src/`. Data shapes come from `@beatriz/shared` (see [backend conventions → Shared module](backend-conventions.md#shared-module)).

## Structure

-   `app/`: providers (`App.tsx`), the route list (`routes.tsx`, mounted by `Router.tsx`) and layout.
-   `features/<name>/` mirror the backend modules and contain `api/queries`, `api/mutations`, `components/`, `pages/`, `context/`, `utils/`.
-   `shared/`: code used by several features (API client, UI components, utils).

## API calls

-   Every request goes through the axios instance in `frontend/src/shared/api/apiConfig.ts`: it adds the Bearer token from sessionStorage and refreshes it once on a 401.
-   TanStack Query hooks, **one hook per file**, in `features/<name>/api/queries` or `api/mutations`. Query keys live in `frontend/src/shared/api/queryKeys.ts`. New hook: skill `add-frontend-query`.
-   Responses follow the backend envelope `{ status, data: {...} }`.

## State

-   `OrderContext` holds the cart. The token, user id, cart and discount code are kept in sessionStorage (`shared/utils/sessionStorage.ts`); read the session through `features/auth/utils/session.ts` (`getUserId`, `isLoggedIn`, `saveSession`).
-   The purchase flow pages (hall, blocks, seats, ticket choice, summary) keep their selection in the URL and read it with `useSearchParams`; the URL is the single source of truth, not component state.

## Styling

-   CSS modules per component + Tailwind + shadcn/ui.
-   `frontend/src/shared/components/ui/` are generated shadcn components: do not hand-edit them.
-   UI text is in Polish.

## Code style

-   Prettier: tabs (width 4), `printWidth` 120, single quotes, `arrowParens: avoid`.
-   ESLint: `npm run lint` in `frontend/`.
