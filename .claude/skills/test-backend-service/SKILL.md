---
name: test-backend-service
description: Use when writing or fixing backend unit tests (services, utils, mappers) with Vitest — mocking Mongoose models, mockQuery, catchAsyncError and the result/expected convention.
---

# Backend unit tests

Reference: `backend/tests/unit/modules/discountCodes/discountCodes.service.test.ts`.

## Location

Mirror the source: `backend/modules/x/x.service.ts` → `backend/tests/unit/modules/x/x.service.test.ts`; `backend/utils/y.ts` → `backend/tests/unit/utils/y.test.ts`. Mappers go in `tests/unit/modules/mappers.test.ts`. Import `describe, expect, it, vi` explicitly from `vitest` (no globals in backend).

## Mock the models, never the DB

```ts
import ThingModel from '../../../../modules/things/things.model.ts';
import { mockQuery } from '../../../helpers/mockQuery.ts';
import { catchAsyncError } from '../../../helpers/catchError.ts';
import { findThings } from '../../../../modules/things/things.service.ts';

vi.mock('../../../../modules/things/things.model.ts', () => ({
	default: { find: vi.fn(), findById: vi.fn(), create: vi.fn() },
}));

const Thing = vi.mocked(ThingModel);
```

-   List only the model methods the service calls. Mock other modules the same way (e.g. `users.model.ts`, `utils/email.ts`, `payments.stripe.ts`), so tests never touch Mongo, Stripe or email.
-   `restoreMocks: true` is on — mocks reset between tests; set return values inside each test.
-   Chained queries (`.select()`, `.populate()`, `.sort()`, `.lean()`, `.exec()`): return `mockQuery(result)`, then assert chain calls: `expect(query.select).toHaveBeenCalledWith('-__v')`.
-   Plain awaited calls: `Thing.findOne.mockResolvedValue(doc as never)`.
-   Documents that get saved: fake objects with `save: vi.fn()`. Build fakes with small factories (`fakeThing(overrides)`).

## Conventions (required)

Each test computes `result` and compares it with `expected`:

```ts
it('returns codes without the version field', async () => {
	const query = mockQuery(codes);
	Thing.find.mockReturnValue(query as never);

	const result = await findThings();
	const expected = codes;

	expect(result).toEqual(expected);
});
```

Errors — capture them, then assert like any value:

```ts
const result = await catchAsyncError(createThing({ ...input, value: -1 }));
const expected = { statusCode: 400, message: 'Wartość nie może być liczbą ujemną' };

expect(result).toMatchObject(expected);
expect(Thing.create).not.toHaveBeenCalled();
```

Use `catchError(fn)` for sync code. Use `it.each([...])` for tables of similar cases. Test names are English; error messages match the source (some are Polish).

## Env

Values like `JWT_SECRET` come from `backend/.env.test` (fake, committed). Add new required env vars there, never read `.env.local`.

## Run

```bash
npm run --silent test:quiet -- backend/tests/unit/modules/things
npm run --silent test:quiet -- backend/tests/unit/modules/things/things.service.test.ts -t "returns codes"
```
