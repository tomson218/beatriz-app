---
name: test-frontend-page
description: Use when writing or fixing frontend tests for React pages or components — renderWithProviders, MSW handlers per test, user-event, localStorage state and navigation asserts.
---

# Frontend page/component tests

References: `frontend/tests/unit/features/discountCodes/components/DiscountCodeForm.test.tsx`, `frontend/tests/unit/features/tickets/pages/Seats.test.tsx`.

## Location and setup

-   Mirror `src/`: `src/features/x/pages/Y/Y.tsx` → `frontend/tests/unit/features/x/pages/Y.test.tsx`. Pure utils → `.test.ts`.
-   Vitest globals are on (`describe`, `it`, `expect`, `vi`, `beforeEach` need no import).
-   `tests/setup.ts` already: starts MSW with `onUnhandledRequest: 'error'`, stubs `matchMedia`/`ResizeObserver`, and after each test resets handlers, clears `localStorage`/`sessionStorage` and the URL.

## Render

```tsx
import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import Thing from '@/features/things/pages/Thing/Thing';
import { renderWithProviders } from '../../../../helpers/render';
import { apiUrl, server } from '../../../../helpers/server';

const { user, queryClient } = renderWithProviders(<Thing />, { route: '/things/1?tab=a', path: '/things/:id' });
```

-   `renderWithProviders` wraps React Query (no retries), Google OAuth, `UserContextProvider`, `OrderContextProvider`, Mantine and a `MemoryRouter`. `route` also sets `window.location` (some pages read params from it).
-   Navigation: assert `screen.getByTestId('location')` text (rendered by the helper), e.g. `toHaveTextContent('/success')`.
-   App state lives in localStorage (keys like `ORDERS`, `totalPrice`, `code`, `token`) — seed it **before** rendering with `localStorage.setItem(key, JSON.stringify(value))`.

## API mocking (MSW)

Every request must have a handler registered in that test, otherwise the test fails:

```tsx
let requestBody: unknown;
server.use(
	http.post(apiUrl('/discount-codes/apply'), async ({ request }) => {
		requestBody = await request.json();
		return HttpResponse.json({ status: 'success', data: { discount: 0.2 } });
	}),
);
```

Errors: `HttpResponse.json({ status: 'fail', message: '...' }, { status: 409 })`. Match the backend envelope `{ status, data: {...} }`.

## Interact and assert

-   Use `user` from the render result: `await user.type(screen.getByLabelText('...'), 'x')`, `await user.click(screen.getByRole('button', { name: '...' }))`.
-   Query by role/label/text with the **Polish UI text**; wait with `await screen.findBy...`.
-   Same convention as backend — compute `result`, compare with `expected`:
    ```tsx
    const result = (await screen.findByText(expected)).textContent;
    expect(result).toBe(expected);
    ```
-   Silence noisy hooks: `beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); })`.
-   `it.each` for status-code → message tables.

## API hooks (TanStack Query)

Test each query/mutation hook in `tests/unit/features/<feature>/api/queries.test.tsx` / `mutations.test.tsx`:

-   `renderQueryHook(() => useXQuery(id), { initialProps, queryClient, route })` from `tests/helpers/renderQueryHook.tsx`: `renderHook` in a fresh `QueryClient` (no retries) + `MemoryRouter` (navigation in `getByTestId('location')`).
-   `const requests = mockEndpoint('post', '/orders', { body, status })` registers the MSW handler and records `{ path, query, body, authorization }` of each request.
-   Queries: `await waitFor(() => expect(hook.current.isSuccess).toBe(true))`, then compare `data`; check the cache with `queryClient.getQueryData(queryKeys...)`; for disabled queries assert `fetchStatus === 'idle'`.
-   Mutations: `act(() => hook.current.mutate(vars))`; `vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }))` to assert toasts; pass a pre-filled `queryClient` and check `getQueryState(key)?.isInvalidated`. Delayed `navigate` → `vi.useFakeTimers({ shouldAdvanceTime: true })` + `vi.advanceTimersByTime`.
-   jsdom `FormData` bodies reach MSW as `[object FormData]`: spy on the axios instance instead.

## Multi-page flows (integration)

For a flow across pages (login → home → … → summary) write it in `frontend/tests/integration/` with `renderApp('/home')` from `tests/helpers/renderApp.tsx` (real routes, layout and `ProtectedRoutes`). Assert the URL with `currentUrl()` (there is no `location` test id there). Start from `seedLoggedInUser()` + `mockAppApi()` in `tests/integration/fixtures.ts`, then add the flow's own handlers. Give the `describe` a longer timeout (`{ timeout: 20_000 }`).

## Run

```bash
npm run --silent test:quiet -- frontend/tests/unit/features/things
```

(`npm test` inside `frontend/` is watch mode — use `npm run --silent test:quiet`.)
