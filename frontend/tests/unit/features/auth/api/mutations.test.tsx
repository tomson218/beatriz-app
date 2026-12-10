import { act, screen, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import useLoginUserMutation from '@/features/auth/api/mutations/useLoginUserMutation';
import useSignUpUserMutation from '@/features/auth/api/mutations/useSignUpUserMutation';
import useGoogleLoginMutation from '@/features/auth/api/mutations/useGoogleLoginMutation';
import useFacebookLoginMutation from '@/features/auth/api/mutations/useFacebookLoginMutation';
import useLogoutUserMutation from '@/features/auth/api/mutations/useLogoutUserMutation';
import { getItemSessionStorage } from '@/shared/utils/sessionStorage';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

const AUTH_RESPONSE = { status: 'success', data: { accessToken: 'access-1', user: { _id: 'user-1' } } };

const session = () => ({ token: getItemSessionStorage('token'), userId: getItemSessionStorage('user-id') });

/** The auth mutations navigate after a delay; fake timers (that still follow real time for MSW) skip it. */
const skipRedirectDelay = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('auth API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.useFakeTimers({ shouldAdvanceTime: true });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	describe('useLoginUserMutation', () => {
		it('sends the credentials, stores the session and opens the home page', async () => {
			const requests = mockEndpoint('post', '/auth/login', { body: AUTH_RESPONSE });
			const { result: hook } = renderQueryHook(() => useLoginUserMutation());

			act(() => hook.current.mutate({ email: 'jan@example.com', password: 'secret-password' }));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			await skipRedirectDelay(2000);
			const result = {
				body: requests[0].body,
				session: session(),
				toast: vi.mocked(toast.success).mock.calls[0][0],
				location: screen.getByTestId('location').textContent,
			};
			const expected = {
				body: { email: 'jan@example.com', password: 'secret-password' },
				session: { token: 'access-1', userId: 'user-1' },
				toast: 'Pomyślnie zalogowano się',
				location: '/home',
			};

			expect(result).toEqual(expected);
		});

		it('stores nothing and stays on the page when the credentials are wrong', async () => {
			mockEndpoint('post', '/auth/login', {
				body: { status: 'fail', message: 'Nieprawidłowy e-mail lub hasło.' },
				status: 401,
			});
			const { result: hook } = renderQueryHook(() => useLoginUserMutation());

			act(() => hook.current.mutate({ email: 'jan@example.com', password: 'wrong-password' }));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			await skipRedirectDelay(2000);
			const result = {
				session: session(),
				toast: vi.mocked(toast.error).mock.calls[0][0],
				location: screen.getByTestId('location').textContent,
			};
			const expected = {
				session: { token: null, userId: null },
				toast: 'Logowanie nie powiodło się',
				location: '/',
			};

			expect(result).toEqual(expected);
		});
	});

	describe('useSignUpUserMutation', () => {
		it('creates the account, stores the session and opens the home page', async () => {
			const newUser = {
				username: 'jan',
				email: 'jan@example.com',
				password: 'secret-password',
				passwordConfirm: 'secret-password',
			};
			const requests = mockEndpoint('post', '/auth/signup', { body: AUTH_RESPONSE, status: 201 });
			const { result: hook } = renderQueryHook(() => useSignUpUserMutation(), { route: '/register' });

			act(() => hook.current.mutate(newUser as Parameters<typeof hook.current.mutate>[0]));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			await skipRedirectDelay(2000);
			const result = {
				body: requests[0].body,
				session: session(),
				location: screen.getByTestId('location').textContent,
			};
			const expected = {
				body: newUser,
				session: { token: 'access-1', userId: 'user-1' },
				location: '/home',
			};

			expect(result).toEqual(expected);
		});

		it('shows an error when the e-mail is already taken', async () => {
			mockEndpoint('post', '/auth/signup', { body: { status: 'fail', message: 'Duplicate email' }, status: 409 });
			const { result: hook } = renderQueryHook(() => useSignUpUserMutation(), { route: '/register' });

			act(() => hook.current.mutate({ email: 'jan@example.com' } as Parameters<typeof hook.current.mutate>[0]));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { session: session(), toast: vi.mocked(toast.error).mock.calls[0][0] };
			const expected = {
				session: { token: null, userId: null },
				toast: 'Próba stworzenia konta nie powiodła się',
			};

			expect(result).toEqual(expected);
		});
	});

	describe.each([
		{ name: 'useGoogleLoginMutation', useHook: useGoogleLoginMutation, path: '/auth/google' },
		{ name: 'useFacebookLoginMutation', useHook: useFacebookLoginMutation, path: '/auth/facebook' },
	])('$name', ({ useHook, path }) => {
		it(`posts the provider data to ${path}, stores the session and opens the home page`, async () => {
			const providerData = { token: 'provider-token' };
			const requests = mockEndpoint('post', path, { body: AUTH_RESPONSE });
			const { result: hook } = renderQueryHook(() => useHook());

			act(() => hook.current.mutate(providerData as never));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			await skipRedirectDelay(2000);
			const result = {
				body: requests[0].body,
				session: session(),
				location: screen.getByTestId('location').textContent,
			};
			const expected = {
				body: providerData,
				session: { token: 'access-1', userId: 'user-1' },
				location: '/home',
			};

			expect(result).toEqual(expected);
		});

		it('shows an error when the provider login fails', async () => {
			mockEndpoint('post', path, { body: { status: 'fail', message: 'Invalid token' }, status: 401 });
			const { result: hook } = renderQueryHook(() => useHook());

			act(() => hook.current.mutate({} as never));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = vi.mocked(toast.error).mock.calls[0][0];
			const expected = 'Nie udało się zalogować';

			expect(result).toBe(expected);
		});
	});

	describe('useLogoutUserMutation', () => {
		it('logs out with the access token, clears the storage and opens the login page', async () => {
			sessionStorage.setItem('token', JSON.stringify('access-1'));
			sessionStorage.setItem('user-id', JSON.stringify('user-1'));
			sessionStorage.setItem('ORDERS', JSON.stringify([]));
			const requests = mockEndpoint('post', '/auth/logout', { body: { status: 'success', message: 'Bye' } });
			const { result: hook } = renderQueryHook(() => useLogoutUserMutation(), { route: '/home' });

			act(() => hook.current.mutate());
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			await skipRedirectDelay(1000);
			const result = {
				authorization: requests[0].authorization,
				storedKeys: sessionStorage.length,
				location: screen.getByTestId('location').textContent,
			};
			const expected = { authorization: 'Bearer access-1', storedKeys: 0, location: '/' };

			expect(result).toEqual(expected);
		});

		it('keeps the session when the logout request fails', async () => {
			sessionStorage.setItem('token', JSON.stringify('access-1'));
			mockEndpoint('post', '/auth/logout', { body: { status: 'error' }, status: 500 });
			const { result: hook } = renderQueryHook(() => useLogoutUserMutation(), { route: '/home' });

			act(() => hook.current.mutate());
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { token: getItemSessionStorage('token'), toast: vi.mocked(toast.error).mock.calls[0][0] };
			const expected = { token: 'access-1', toast: 'Wylogowanie nie powiodło się' };

			expect(result).toEqual(expected);
		});
	});
});
