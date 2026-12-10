import { waitFor } from '@testing-library/react';
import useGetOccupiedSeatsQuery from '@/features/tickets/api/queries/useGetOccupiedSeatsQuery';
import useGetTicketsByUserQuery from '@/features/tickets/api/queries/useGetTicketsByUserQuery';
import { queryKeys } from '@/shared/api/queryKeys';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

describe('tickets API queries', () => {
	describe('useGetOccupiedSeatsQuery', () => {
		it('asks for the occupied seats of one sector and block', async () => {
			const requests = mockEndpoint('get', '/events/event-1/occupied-seats', {
				body: { status: 'success', data: { occupiedSeats: [2, 5] } },
			});
			const { result: hook, queryClient } = renderQueryHook(() =>
				useGetOccupiedSeatsQuery('event-1', 'A', 'blue'),
			);

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				data: hook.current.data,
				query: requests[0].query,
				cached: queryClient.getQueryData(queryKeys.occupiedSeats.bySector('event-1', 'A', 'blue')),
			};
			const expected = { data: [2, 5], query: { sector: 'A', block: 'blue' }, cached: [2, 5] };

			expect(result).toEqual(expected);
		});
	});

	describe('useGetTicketsByUserQuery', () => {
		it("returns the user's tickets", async () => {
			const ticket = { _id: 'ticket-1', price: 90, type: 'normal' };
			const requests = mockEndpoint('get', '/users/user-1/tickets', {
				body: { status: 'success', data: { tickets: [ticket] } },
			});
			const { result: hook } = renderQueryHook(() => useGetTicketsByUserQuery('user-1'));

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { data: hook.current.data, path: requests[0].path };
			const expected = { data: [ticket], path: '/users/user-1/tickets' };

			expect(result).toEqual(expected);
		});
	});
});
