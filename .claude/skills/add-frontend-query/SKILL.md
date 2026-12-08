---
name: add-frontend-query
description: Use when the frontend needs to fetch or send data to the backend API — adding a TanStack Query query or mutation hook, its query key, and wiring it to the axios client.
---

# Add a React Query hook (frontend)

One hook per file, default export, in the feature that owns the data:

-   reads → `frontend/src/features/<feature>/api/queries/useGet<Thing>Query.ts`
-   writes → `frontend/src/features/<feature>/api/mutations/use<Verb><Thing>Mutation.ts`

References: `frontend/src/features/events/api/queries/useGetEventByIdQuery.ts`, `frontend/src/features/events/api/mutations/useAddEventToFavouriteMutation.ts`.

## Rules

-   Always call the API through `instance` from `@/shared/api/apiConfig` (default import). It already has the `/api/v2` base URL, adds the Bearer token and refreshes it after a 401. Never use `fetch` or a new axios instance. Paths are relative: `instance.get('/events/${id}')`.
-   Request/response types come from `@beatriz/shared/<module>` (e.g. `EventDto`, `ApplyDiscountCodeRequest`). Add missing types there, not in the frontend.
-   Backend responses are `{ status, data: { <key>: ... } }` — queries usually return the unwrapped value (`response.data.data.event`); mutations usually return `response.data` typed with the shared `*Response` type.
-   Import alias `@/` → `frontend/src/`.

## Query

```ts
const useGetThingQuery = (id: ThingDto['_id']) => {
	const getThing = async (): Promise<ThingDto> => {
		const response = await instance.get(`/things/${id}`);
		return response.data.data.thing;
	};

	return useQuery({ queryKey: queryKeys.things.detail(id), queryFn: getThing });
};

export default useGetThingQuery;
```

Add the key to `frontend/src/shared/api/queryKeys.ts` as plain arrays, in the same shape as the others:

```ts
things: {
	all: ['things'], // only if a mutation refreshes every "things" query
	list: () => ['things', 'list'],
	detail: (thingId: string) => ['things', 'detail', thingId],
},
```

## Mutation

-   `useMutation({ mutationFn, onSuccess, onError })`.
-   User feedback with `toast` from `react-hot-toast`; messages are in **Polish** (e.g. `'Pomyślnie dodano ...'`, `'Nie udało się ...'`).
-   Refresh affected data: invalidate via `useQueryClient().invalidateQueries({ queryKey: queryKeys.things.all })`, or accept an optional `refetch` callback as existing favourites mutations do.
-   Error status codes for user-facing messages: `(error as AxiosError).response?.status`.

## Test

Hooks are tested through the component/page that uses them with MSW (see `test-frontend-page`). Pure helpers go in `features/<feature>/utils/` and get plain unit tests.

## Check

```bash
npm run typecheck
cd frontend && npm run lint
```
