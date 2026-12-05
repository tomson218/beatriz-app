# Frontend conventions

React 18 + Vite + TypeScript in `frontend/src/`. Import alias `@` → `src/`. Data shapes come from `@beatriz/shared` (see [backend conventions → Shared module](backend-conventions.md#shared-module)).

## Structure

-   `app/`: providers (`App.tsx`), the route list (`routes.tsx`, mounted by `Router.tsx`) and layout.
-   `features/<name>/` mirror the backend modules and contain `api/queries`, `api/mutations`, `components/`, `pages/`, `context/`, `utils/`.
-   `shared/`: code used by several features (API client, UI components, utils).

## API calls

-   Every request goes through the axios instance in `frontend/src/shared/api/apiConfig.ts`: it adds the Bearer token from localStorage and refreshes it once on a 401.
-   TanStack Query hooks, **one hook per file**, in `features/<name>/api/queries` or `api/mutations`. Query keys live in `frontend/src/shared/api/queryKeys.ts`. New hook: skill `add-frontend-query`.
-   Responses follow the backend envelope `{ status, data: {...} }`.

## State

-   `UserContext` (auth, purchase progress) and `OrderContext` (cart), persisted to localStorage.
-   Some pages (hall, blocks, seats, ticket choice, summary) read their params from `window.location`, not from the router.

## Styling

-   CSS modules per component + Tailwind + Mantine.
-   `frontend/src/shared/components/ui/` are generated shadcn components: do not hand-edit them.
-   UI text is in Polish.

## Code style

-   Prettier: tabs (width 4), `printWidth` 120, single quotes, `arrowParens: avoid`.
-   ESLint: `npm run lint` in `frontend/`.
