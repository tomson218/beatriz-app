# Backend testing

Vitest, config in `backend/vitest.config.ts`. Step-by-step guide with examples: skill `test-backend-service`.

## Running

Use the quiet scripts: they print only failures (test name, error, diff, line) and one summary line, e.g. `OK: 325 passed (19 files)`.

```bash
npm run --silent test:quiet -- backend/tests/unit/utils/discounts.test.ts   # one file (add -t "<test name>" for one test)
npm run --silent test:quiet -- backend                                       # all backend tests
```

The full output (`npm test`, `npm run test:coverage`) only when you need more detail.

## Conventions

-   Unit tests only, in `backend/tests/unit/`, mirroring the source layout. There are no integration or end-to-end tests.
-   Compute `result`, compare it with `expected`.
-   Services are tested with the Mongoose models mocked via `vi.mock`: no database, Stripe or email.
-   Chained queries (`find().populate().sort()…`): `backend/tests/helpers/mockQuery.ts`.
-   Asserting errors: `catchError` / `catchAsyncError` from `backend/tests/helpers/catchError.ts`.
-   `backend/tests/unit/swagger.test.ts` checks that every body-taking endpoint has an example and every protected one declares bearer auth: update `backend/swagger.ts` when changing routes.

## Environment

-   Env comes only from the committed `backend/.env.test` (fake values).
-   The config uppercases the Windows drive letter, because a lowercase `c:` breaks `vi.mock`: keep that when editing it.
