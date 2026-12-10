---
name: add-endpoint
description: Use when adding or changing a backend API endpoint in an existing module (route, controller, service, mapper, Swagger docs, service test). For a brand-new domain module use add-backend-module instead.
---

# Add or change a backend endpoint

Reference module (small, complete): `backend/modules/discountCodes/`. Copy its patterns.

## Steps

1. **Shared types** — add request/response types to `shared/types/<module>.ts`. Use the envelopes from `shared/types/common.ts`:

    - `ItemResponse<'event', EventDto>` → `{ status, data: { event } }`
    - `ListResponse<'events', EventDto>` → `{ status, data: { results, events } }`
    - `ApiResponse<{ discount: number }>` for anything else.
    - Inside `shared/`, import with `#types/*`, `#schemas/*`, `#enums/*` (not relative paths).

2. **Service** (`<module>.service.ts`) — all business logic and DB access live here.

    - Takes plain values (`userId: string`, request body), not `req`/`res`.
    - Validate numbers with `utils/validateNumbers.ts` (`validateNonNegativeNumber(value, 'Polish label')`).
    - Signal HTTP errors by throwing: `throw new AppError('Nie znaleziono kodu rabatowego.', 404)` (from `backend/utils/appError.ts`). 4xx messages reach the client; anything without `statusCode` becomes a generic 500.
    - Build documents from explicit fields — never spread the request body into `Model.create`.
    - Return Mongoose documents typed with `<Name>Document` from `<module>.type.ts`.

3. **Mapper** (`<module>.mapper.ts`) — if a new shape is returned, add/extend `to<Name>Dto` (convert `_id` with `.toString()`, list fields explicitly).

4. **Controller** (`<module>.controller.ts`) — thin wrapper, always this shape:

    ```ts
    export const getThing = async (
    	req: Request<Params, unknown, Body>,
    	res: Response,
    	next: NextFunction,
    ): Promise<void> => {
    	try {
    		const thing = await findThing(req.params.id);
    		res.status(200).json({ status: 'success', data: { thing: toThingDto(thing) } });
    	} catch (error) {
    		next(error);
    	}
    };
    ```

    Logged-in user: `req.user` (typed `UserDocument`); pass `String(req.user._id)` to services. Use 201 for creates.

5. **Route** (`<module>.routes.ts`):

    - `protect` for any logged-in user, then `restrictTo('admin')` / `restrictTo('admin', 'worker')` for roles (from `../../shared/middleware/authMiddleware.ts`).
    - `router.param('id', validateObjectId)` for every ObjectId path param.
    - Relative imports **must end in `.ts`**.
    - Nested resources may live in another module's router (e.g. `/events/:eventId/posts` is in `events.routes.ts` calling `posts.controller.ts`).

6. **Swagger** (`backend/swagger.ts`, under `paths`) — required, `tests/unit/swagger.test.ts` fails otherwise:

    - Full path with `/api/v2/` prefix, OpenAPI params as `{id}`.
    - Protected endpoint → spread `...secured`. Only auth signup/login/refresh/google/facebook and the Stripe webhook are public.
    - POST/PUT/PATCH with a body → `requestBody: jsonBody(schemaOrRef, example)` with a realistic example (use `EXAMPLE_EVENT_ID` etc.).
    - Path params → `parameters: [pathParam('id', EXAMPLE_EVENT_ID)]`.
    - `responses: responses({ 200: '...', 400: '...', ...UNAUTHORIZED, ...FORBIDDEN })`.
    - Reuse an existing `tags` entry.

7. **Test** — add cases to `backend/tests/unit/modules/<module>/<module>.service.test.ts` (see the `test-backend-service` skill). Controllers/routes are not unit tested.

8. **Frontend** — if the UI calls it, add a hook (see `add-frontend-query`).

## Check

```bash
npm run --silent test:quiet -- backend/tests/unit/swagger.test.ts backend/tests/unit/modules/<module>
cd backend && npm run lint
```
