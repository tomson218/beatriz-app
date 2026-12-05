import { waitFor } from '@testing-library/react';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

const USER = { _id: 'user-1', username: 'jan', email: 'jan@example.com', role: 'user' };

describe('users API queries', () => {
	describe('useGetUserByIdQuery', () => {
		it('returns the user', async () => {
			mockEndpoint('get', '/users/user-1', { body: { status: 'success', data: { user: USER } } });
			const { result: hook } = renderQueryHook(() => useGetUserByIdQuery('user-1'));

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = hook.current.data;
			const expected = USER;

			expect(result).toEqual(expected);
		});

		it('sends no request while there is no user id', () => {
			const { result: hook } = renderQueryHook(() => useGetUserByIdQuery(null));

			const result = hook.current.fetchStatus;
			const expected = 'idle';

			expect(result).toBe(expected);
		});

		it('starts fetching once the user id is known (after login)', async () => {
			mockEndpoint('get', '/users/user-1', { body: { status: 'success', data: { user: USER } } });
			const { result: hook, rerender } = renderQueryHook((id: string | null) => useGetUserByIdQuery(id), {
				initialProps: null as string | null,
			});

			rerender('user-1');
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = hook.current.data?.role;
			const expected = 'user';

			expect(result).toBe(expected);
		});
	});
});
