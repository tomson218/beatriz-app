import { act, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import type { CartTicket } from '@beatriz/shared/orders';
import useAddUserCartMutation from '@/features/orders/api/mutations/useAddUserCartMutation';
import useCreateCheckoutSessionMutation from '@/features/orders/api/mutations/useCreateCheckoutSessionMutation';
import useCreateOfflineOrderMutation from '@/features/orders/api/mutations/useCreateOfflineOrderMutation';
import useUpdateOrderStatusMutation from '@/features/orders/api/mutations/useUpdateOrderStatusMutation';
import { queryKeys } from '@/shared/api/queryKeys';
import { createTestQueryClient } from '../../../../helpers/render';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

const CART: CartTicket[] = [
	{ eventId: 'event-1', sector: 'A', block: 'blue', seating: '3', price: 90, type: 'normal' },
	{ eventId: 'event-1', sector: 'A', block: 'blue', seating: '4', price: 45, type: 'child' },
];

const ORDER = { _id: 'order-1', status: 'pending', totalAmount: 135, currency: 'PLN', tickets: [] };

/** A query client that already holds the orders lists, to check which ones a mutation invalidates. */
const clientWithCachedOrders = () => {
	const queryClient = createTestQueryClient();
	queryClient.setQueryData(queryKeys.orders.byUser('user-1'), [ORDER]);
	queryClient.setQueryData(queryKeys.orders.pending(), [ORDER]);
	queryClient.setQueryData(queryKeys.events.list(), []);

	return queryClient;
};

const isInvalidated = (queryClient: ReturnType<typeof createTestQueryClient>, queryKey: readonly unknown[]) =>
	queryClient.getQueryState(queryKey)?.isInvalidated;

describe('orders API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	describe('useAddUserCartMutation', () => {
		it('saves the cart on the user', async () => {
			const requests = mockEndpoint('put', '/users/me/cart', { body: { status: 'success', data: {} } });
			const { result: hook } = renderQueryHook(() => useAddUserCartMutation());

			act(() => hook.current.mutate(CART));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { body: requests[0].body, toast: vi.mocked(toast.success).mock.calls[0][0] };
			const expected = { body: { cart: CART }, toast: 'Pomyślnie dodano do koszyka' };

			expect(result).toEqual(expected);
		});

		it('shows an error when the cart cannot be saved', async () => {
			mockEndpoint('put', '/users/me/cart', { body: { status: 'error' }, status: 500 });
			const { result: hook } = renderQueryHook(() => useAddUserCartMutation());

			act(() => hook.current.mutate(CART));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = vi.mocked(toast.error).mock.calls[0][0];
			const expected = 'Nie udało się dodać do koszyka';

			expect(result).toBe(expected);
		});
	});

	describe('useCreateCheckoutSessionMutation', () => {
		it.each([
			{ storedCode: undefined, discountCode: undefined },
			{ storedCode: 'PROMO20', discountCode: 'PROMO20' },
			{ storedCode: '', discountCode: undefined },
		])(
			'sends the cart with discount code $discountCode (stored: "$storedCode")',
			async ({ storedCode, discountCode }) => {
				if (storedCode !== undefined) sessionStorage.setItem('code', JSON.stringify(storedCode));
				const requests = mockEndpoint('post', '/checkout-sessions', { body: { url: null } });
				const { result: hook } = renderQueryHook(() => useCreateCheckoutSessionMutation());

				act(() => hook.current.mutate(CART));
				await waitFor(() => expect(hook.current.isSuccess).toBe(true));
				const result = requests[0].body;
				const expected = discountCode ? { products: CART, discountCode } : { products: CART };

				expect(result).toEqual(expected);
			},
		);

		it('shows an error when the session cannot be created', async () => {
			mockEndpoint('post', '/checkout-sessions', { body: { status: 'error' }, status: 500 });
			const { result: hook } = renderQueryHook(() => useCreateCheckoutSessionMutation());

			act(() => hook.current.mutate(CART));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = vi.mocked(toast.error).mock.calls[0][0];
			const expected = 'Nieudane utworzenie sesji realizacji zakupu';

			expect(result).toBe(expected);
		});
	});

	describe('useCreateOfflineOrderMutation', () => {
		it('places the order, forgets the discount code and invalidates every orders list', async () => {
			sessionStorage.setItem('code', JSON.stringify('PROMO20'));
			const requests = mockEndpoint('post', '/orders', {
				body: { status: 'success', data: { order: ORDER } },
				status: 201,
			});
			const queryClient = clientWithCachedOrders();
			const { result: hook } = renderQueryHook(() => useCreateOfflineOrderMutation(), { queryClient });

			act(() => hook.current.mutate(CART));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				body: requests[0].body,
				storedCode: sessionStorage.getItem('code'),
				invalidated: {
					userOrders: isInvalidated(queryClient, queryKeys.orders.byUser('user-1')),
					pendingOrders: isInvalidated(queryClient, queryKeys.orders.pending()),
					events: isInvalidated(queryClient, queryKeys.events.list()),
				},
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				body: { products: CART, discountCode: 'PROMO20' },
				storedCode: null,
				invalidated: { userOrders: true, pendingOrders: true, events: false },
				toast: 'Zamówienie czeka na potwierdzenie wpłaty',
			};

			expect(result).toEqual(expected);
		});

		it.each([
			{ status: 409, message: 'Wybrane miejsce jest już zajęte' },
			{ status: 400, message: 'Nie udało się złożyć zamówienia' },
			{ status: 500, message: 'Nie udało się złożyć zamówienia' },
		])('shows "$message" for HTTP $status and keeps the discount code', async ({ status, message }) => {
			sessionStorage.setItem('code', JSON.stringify('PROMO20'));
			mockEndpoint('post', '/orders', { body: { status: 'fail' }, status });
			const { result: hook } = renderQueryHook(() => useCreateOfflineOrderMutation());

			act(() => hook.current.mutate(CART));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = {
				toast: vi.mocked(toast.error).mock.calls[0][0],
				storedCode: sessionStorage.getItem('code'),
			};
			const expected = { toast: message, storedCode: '"PROMO20"' };

			expect(result).toEqual(expected);
		});
	});

	describe('useUpdateOrderStatusMutation', () => {
		it.each([
			{ status: 'paid' as const, message: 'Wpłata została zatwierdzona' },
			{ status: 'rejected' as const, message: 'Wpłata została odrzucona' },
		])('marks the order as $status and refreshes the orders lists', async ({ status, message }) => {
			const requests = mockEndpoint('patch', '/orders/order-1', {
				body: { status: 'success', data: { order: { ...ORDER, status } } },
			});
			const queryClient = clientWithCachedOrders();
			const { result: hook } = renderQueryHook(() => useUpdateOrderStatusMutation(), { queryClient });

			act(() => hook.current.mutate({ orderId: 'order-1', status }));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				body: requests[0].body,
				pendingInvalidated: isInvalidated(queryClient, queryKeys.orders.pending()),
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = { body: { status }, pendingInvalidated: true, toast: message };

			expect(result).toEqual(expected);
		});

		it('shows an error and leaves the lists alone when the decision cannot be saved', async () => {
			mockEndpoint('patch', '/orders/order-1', { body: { status: 'fail' }, status: 400 });
			const queryClient = clientWithCachedOrders();
			const { result: hook } = renderQueryHook(() => useUpdateOrderStatusMutation(), { queryClient });

			act(() => hook.current.mutate({ orderId: 'order-1', status: 'paid' }));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = {
				pendingInvalidated: isInvalidated(queryClient, queryKeys.orders.pending()),
				toast: vi.mocked(toast.error).mock.calls[0][0],
			};
			const expected = { pendingInvalidated: false, toast: 'Nie udało się zapisać decyzji' };

			expect(result).toEqual(expected);
		});
	});
});
