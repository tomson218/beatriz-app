---
name: add-backend-module
description: Use when creating a new backend domain module (a new resource/collection) — Mongoose schema in shared/, the six module files, router mounting in app.ts, Swagger tag and tests.
---

# Add a new backend module

Reference: `backend/modules/discountCodes/` (all files short). Use the same names: `modules/<name>/<name>.<part>.ts` with camelCase plural `<name>` (e.g. `discountCodes`).

## 1. Shared package (`shared/`)

-   `shared/schemas/<name>Schema.ts` — `export const <name>Schema = new Schema({...})` with validation messages (see `discountCodeSchema.ts`). Reusable sub-schemas go in `schemas/utils.ts`.
-   `shared/types/<name>.ts` — derive from the schema, don't redefine fields:

    ```ts
    import type { ApiResponse, ItemResponse, ListResponse } from '#types/common';
    import type { Types, InferSchemaType } from 'mongoose';
    import type { thingSchema } from '#schemas/thingSchema';

    export type Thing = InferSchemaType<typeof thingSchema> & { _id: Types.ObjectId };
    export interface ThingDto extends Omit<Thing, '_id'> {
    	_id: string;
    }
    export type ThingRequest = Pick<Thing, 'fieldA' | 'fieldB'>;
    export type GetAllThingsResponse = ListResponse<'things', ThingDto>;
    ```

-   New enums → `shared/enums/<name>.ts` as `export const X = [...] as const`.
-   **Add every new file to `exports` in `shared/package.json`** (`"./<name>": "./types/<name>.ts"`, `"./schemas/<name>Schema": "./schemas/<name>Schema.ts"`). Without it, imports from backend/frontend fail.

## 2. Module files (`backend/modules/<name>/`)

| File                   | Content                                                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `<name>.model.ts`      | `const ThingModel = model('Thing', thingSchema, '<collection>'); export default ThingModel;` — nothing else                                      |
| `<name>.type.ts`       | `export type ThingDocument = HydratedDocumentFromSchema<typeof thingSchema>;` plus backend-only types (route params etc.)                        |
| `<name>.service.ts`    | business logic, throws `Object.assign(new Error(msg), { statusCode })`                                                                           |
| `<name>.mapper.ts`     | `toThingDto(doc): ThingDto` with `_id: doc._id.toString()` and explicit fields                                                                   |
| `<name>.controller.ts` | thin try/catch → `res.status(..).json({ status: 'success', data: {...} })`, `next(error)`                                                        |
| `<name>.routes.ts`     | `express.Router({ caseSensitive: true, strict: true })`, `protect`/`restrictTo`, `router.param('id', validateObjectId)`, `export default router` |

Relative imports end in `.ts`. Follow the `add-endpoint` skill for details of each layer.

## 3. Wire it up

-   `backend/app.ts`: import the router and mount it with the other routers: `app.use('/api/v2/<kebab-name>', thingRouter);` — **before** `swaggerDocs(app)` and the final `notFoundHandler`/`errorHandler`.
-   `backend/swagger.ts`: add a tag to `tags` and the paths (with `...secured`, `jsonBody` examples) — `swagger.test.ts` enforces this.
-   Add a mapper case to `backend/tests/unit/modules/mappers.test.ts` and a service test file `backend/tests/unit/modules/<name>/<name>.service.test.ts` (see `test-backend-service`).
-   Frontend side: a `frontend/src/features/<name>/` folder and a key group in `queryKeys.ts` (see `add-frontend-query`).

## Check

```bash
npm --workspace shared run typecheck
npm run --silent test:quiet -- backend/tests
cd backend && npm run lint
```
