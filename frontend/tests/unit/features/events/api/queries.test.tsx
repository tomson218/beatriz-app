import { waitFor } from '@testing-library/react';
import useGetAllEventsQuery from '@/features/events/api/queries/useGetAllEventsQuery';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import useGetFavouriteEventsQuery from '@/features/events/api/queries/useGetFavoriteEventsQuery';
import { queryKeys } from '@/shared/api/queryKeys';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

const EVENT = { _id: 'event-1', name: 'Koncert', prices: { normal: 90 } };
const OTHER_EVENT = { _id: 'event-2', name: 'Festiwal', prices: { normal: 120 } };

describe('events API queries', () => {
	describe('useGetAllEventsQuery', () => {
		it('returns the events and sends the access token', async () => {
			sessionStorage.setItem('token', JSON.stringify('access-1'));
			const requests = mockEndpoint('get', '/events', {
				body: { status: 'success', data: { events: [EVENT, OTHER_EVENT] } },
			});
			const { result: hook } = renderQueryHook(() => useGetAllEventsQuery());

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { data: hook.current.data, authorization: requests[0].authorization };
			const expected = { data: [EVENT, OTHER_EVENT], authorization: 'Bearer access-1' };

			expect(result).toEqual(expected);
		});

		it('is in the error state when the server fails', async () => {
			mockEndpoint('get', '/events', { body: { status: 'error', message: 'Boom' }, status: 500 });
			const { result: hook } = renderQueryHook(() => useGetAllEventsQuery());

			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { data: hook.current.data, error: hook.current.error?.message };
			const expected = { data: undefined, error: 'Request failed with status code 500' };

			expect(result).toEqual(expected);
		});
	});

	describe('useGetEventByIdQuery', () => {
		it('fetches one event and caches it under its detail key', async () => {
			const requests = mockEndpoint('get', '/events/event-1', {
				body: { status: 'success', data: { event: EVENT } },
			});
			const { result: hook, queryClient } = renderQueryHook(() => useGetEventByIdQuery('event-1'));

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				data: hook.current.data,
				cached: queryClient.getQueryData(queryKeys.events.detail('event-1')),
				requests: requests.length,
			};
			const expected = { data: EVENT, cached: EVENT, requests: 1 };

			expect(result).toEqual(expected);
		});

		it('fetches the new event when the id changes', async () => {
			mockEndpoint('get', '/events/event-1', { body: { status: 'success', data: { event: EVENT } } });
			mockEndpoint('get', '/events/event-2', { body: { status: 'success', data: { event: OTHER_EVENT } } });
			const { result: hook, rerender } = renderQueryHook((id: string) => useGetEventByIdQuery(id), {
				initialProps: 'event-1',
			});
			await waitFor(() => expect(hook.current.data).toEqual(EVENT));

			rerender('event-2');
			await waitFor(() => expect(hook.current.data).toEqual(OTHER_EVENT));
			const result = hook.current.data?.name;
			const expected = 'Festiwal';

			expect(result).toBe(expected);
		});

		it('is in the error state when the event does not exist', async () => {
			mockEndpoint('get', '/events/missing', { body: { status: 'fail', message: 'No event' }, status: 404 });
			const { result: hook } = renderQueryHook(() => useGetEventByIdQuery('missing'));

			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = hook.current.data;

			expect(result).toBeUndefined();
		});
	});

	describe('useGetFavouriteEventsQuery', () => {
		it("returns the logged-in user's favourite events", async () => {
			const requests = mockEndpoint('get', '/users/me/favourites', {
				body: { status: 'success', data: { events: [OTHER_EVENT] } },
			});
			const { result: hook } = renderQueryHook(() => useGetFavouriteEventsQuery());

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { data: hook.current.data, path: requests[0].path };
			const expected = { data: [OTHER_EVENT], path: '/users/me/favourites' };

			expect(result).toEqual(expected);
		});
	});
});
