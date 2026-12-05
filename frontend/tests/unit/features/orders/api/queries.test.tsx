import { waitFor } from '@testing-library/react';
import useGetPendingOrdersQuery from '@/features/orders/api/queries/useGetPendingOrdersQuery';
import useGetUserOrdersQuery from '@/features/orders/api/queries/useGetUserOrdersQuery';
import { queryKeys } from '@/shared/api/queryKeys';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

const ORDER = { _id: 'order-1', status: 'pending', totalAmount: 180, currency: 'PLN', tickets: [] };

describe('orders API queries', () => {
	describe('useGetUserOrdersQuery', () => {
		it("returns the user's orders and caches them under the user's key", async () => {
			mockEndpoint('get', '/users/me/orders', { body: { status: 'success', data: { orders: [ORDER] } } });
			const { result: hook, queryClient } = renderQueryHook(() => useGetUserOrdersQuery('user-1'));

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				data: hook.current.data,
				cached: queryClient.getQueryData(queryKeys.orders.byUser('user-1')),
			};
			const expected = { data: [ORDER], cached: [ORDER] };

			expect(result).toEqual(expected);
		});

		it('sends no request while nobody is logged in', async () => {
			// No handler: a request would fail the test (`onUnhandledRequest: 'error'`).
			const { result: hook } = renderQueryHook(() => useGetUserOrdersQuery(null));

			const result = { fetchStatus: hook.current.fetchStatus, isPending: hook.current.isPending };
			const expected = { fetchStatus: 'idle', isPending: true };

			expect(result).toEqual(expected);
		});
	});

	describe('useGetPendingOrdersQuery', () => {
		it('asks only for pending orders', async () => {
			const requests = mockEndpoint('get', '/orders', { body: { status: 'success', data: { orders: [ORDER] } } });
			const { result: hook } = renderQueryHook(() => useGetPendingOrdersQuery());

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { data: hook.current.data, query: requests[0].query };
			const expected = { data: [ORDER], query: { status: 'pending' } };

			expect(result).toEqual(expected);
		});
	});
});
