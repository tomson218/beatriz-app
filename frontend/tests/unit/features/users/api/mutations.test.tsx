import { act, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import useUpdateUserDetailsMutation from '@/features/users/api/mutations/useUpdateUserDetailsMutation';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('users API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	describe('useUpdateUserDetailsMutation', () => {
		it("updates the logged-in user's details with the access token", async () => {
			sessionStorage.setItem('token', JSON.stringify('access-1'));
			const changes = { username: 'janek', email: 'janek@example.com' };
			const requests = mockEndpoint('patch', '/users/me', {
				body: { status: 'success', data: { user: { _id: 'user-1', ...changes } } },
			});
			const { result: hook } = renderQueryHook(() => useUpdateUserDetailsMutation());

			act(() => hook.current.mutate(changes as Parameters<typeof hook.current.mutate>[0]));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				body: requests[0].body,
				authorization: requests[0].authorization,
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				body: changes,
				authorization: 'Bearer access-1',
				toast: 'Pomyślnie zaktualizowano dane użytkownika',
			};

			expect(result).toEqual(expected);
		});

		it('shows an error when the update is rejected', async () => {
			mockEndpoint('patch', '/users/me', { body: { status: 'fail', message: 'Invalid email' }, status: 400 });
			const { result: hook } = renderQueryHook(() => useUpdateUserDetailsMutation());

			act(() => hook.current.mutate({} as Parameters<typeof hook.current.mutate>[0]));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = vi.mocked(toast.error).mock.calls[0][0];
			const expected = 'Nie udało się zaktualizować danych użytkownika';

			expect(result).toBe(expected);
		});
	});
});
