# Frontend testing

Vitest + Testing Library + user-event + MSW, config in `frontend/vite.config.ts`, setup in `frontend/tests/setup.ts`. Step-by-step guide with examples: skill `test-frontend-page`.

## Running

Use the quiet scripts: they print only failures and one summary line.

```bash
npm run --silent test:quiet -- frontend/tests/unit/features/orders   # a folder or file (add -t "<test name>" for one test)
npm run --silent test:quiet -- frontend/tests/integration            # integration tests
npm run --silent typecheck:quiet                                     # tsc (frontend + shared), errors only
```

`npm test` inside `frontend/` starts **watch mode**: use `test:quiet` or `npx vitest run` there.

## Conventions

-   Compute `result`, compare it with `expected`.
-   MSW runs with `onUnhandledRequest: 'error'`: each test registers its own handlers (`tests/helpers/server.ts`, `apiUrl()`), and any request without one fails the test.
-   Query by role, label or text using the Polish UI text; wait with `findBy…`.
-   App state lives in localStorage (`ORDERS`, `totalPrice`, `code`, `token`, `user-id`): seed it before rendering. The setup clears it after each test.

## Kinds of tests

| What                       | Where                                                                     | Helper                                                                                      |
| -------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Pages and components       | `frontend/tests/unit/features/<feature>/{pages,components}/`              | `renderWithProviders` (`tests/helpers/render.tsx`); URL in `getByTestId('location')`        |
| API hooks (TanStack Query) | `frontend/tests/unit/features/<feature>/api/{queries,mutations}.test.tsx` | `renderQueryHook` + `mockEndpoint` (`tests/helpers/renderQueryHook.tsx`)                    |
| Utils                      | `frontend/tests/unit/…/utils/*.test.ts`                                   | none                                                                                        |
| Flows across pages         | `frontend/tests/integration/`                                             | `renderApp` + `currentUrl` (`tests/helpers/renderApp.tsx`), `tests/integration/fixtures.ts` |

-   **API hooks**: `renderHook` in a fresh `QueryClient` (no retries). Mock toasts with `vi.mock('react-hot-toast', …)`; check invalidation with `queryClient.getQueryState(key)?.isInvalidated`. jsdom's `FormData` reaches MSW as `[object FormData]`: spy on the axios instance for multipart requests.
-   **Integration**: `renderApp(route)` mounts the real routes (`src/app/routes.tsx`) in a `BrowserRouter`, because pages read params from `window.location` (`MemoryRouter` won't do; `createBrowserRouter` breaks in jsdom). Start with `seedLoggedInUser()` + `mockAppApi()` and give the `describe` `{ timeout: 20_000 }`.

## Environment

-   Env comes only from the committed `frontend/.env.test` (fake values).
-   The config uppercases the Windows drive letter, because a lowercase `c:` breaks `vi.mock`: keep that when editing it.
