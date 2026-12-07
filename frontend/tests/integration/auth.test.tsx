import { http, HttpResponse } from 'msw';
import { screen, waitFor } from '@testing-library/react';
import { getItemSessionStorage } from '@/shared/utils/sessionStorage';
import { apiUrl, server } from '../helpers/server';
import { currentUrl, renderApp } from '../helpers/renderApp';
import { mockAppApi, seedLoggedInUser, USER } from './fixtures';

/** The login and logout mutations navigate after a delay (2 s / 1 s), so the waits are longer than the default. */
const AFTER_REDIRECT = { timeout: 4000 };

describe('Auth flow (integration)', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	it('sends a guest from a protected page to the login page', async () => {
		renderApp('/summary?eventId=event-1');

		await screen.findByRole('heading', { name: 'Zaloguj się' });
		const result = currentUrl();
		const expected = '/';

		expect(result).toBe(expected);
	});

	it('sends an unknown URL to the login page', async () => {
		renderApp('/does-not-exist');

		await screen.findByRole('heading', { name: 'Zaloguj się' });
		const result = currentUrl();
		const expected = '/';

		expect(result).toBe(expected);
	});

	it('logs a guest in and opens the event list with the navbar', async () => {
		mockAppApi();
		server.use(
			http.post(apiUrl('/auth/login'), () =>
				HttpResponse.json({ status: 'success', data: { accessToken: 'access-1', user: USER } }),
			),
		);
		const { user } = renderApp('/');

		await user.type(screen.getByLabelText('Email'), 'jan@example.com');
		await user.type(screen.getByLabelText('Hasło'), 'secret-password');
		await user.click(screen.getByRole('button', { name: 'Zaloguj się' }));
		await screen.findByRole('heading', { name: 'Koncert Rockowy' }, AFTER_REDIRECT);
		const result = {
			url: currentUrl(),
			events: screen.getAllByRole('article').map(article => article.getAttribute('aria-label')),
			logoutVisible: screen.queryByRole('button', { name: 'Wyloguj się' }) !== null,
		};
		const expected = {
			url: '/home',
			events: ['Wydarzenie Koncert Rockowy', 'Wydarzenie Festiwal Lata'],
			logoutVisible: true,
		};

		expect(result).toEqual(expected);
	});

	it('logs the user out from the navbar and closes the protected pages', async () => {
		seedLoggedInUser();
		mockAppApi();
		let isLogoutCalled = false;
		server.use(
			http.post(apiUrl('/auth/logout'), () => {
				isLogoutCalled = true;
				return HttpResponse.json({ status: 'success', message: 'Logged out' });
			}),
		);
		const { user } = renderApp('/home');

		await user.click(await screen.findByRole('button', { name: 'Wyloguj się' }));
		await screen.findByRole('heading', { name: 'Zaloguj się' });
		await waitFor(() => expect(sessionStorage.getItem('token')).toBeNull());
		const result = { isLogoutCalled, url: currentUrl(), userId: sessionStorage.getItem('user-id') };
		const expected = { isLogoutCalled: true, url: '/', userId: null };

		expect(result).toEqual(expected);
	});

	it('refreshes an expired access token and retries the request', async () => {
		seedLoggedInUser();
		mockAppApi();
		const authHeaders: (string | null)[] = [];
		server.use(
			http.get(apiUrl('/events'), ({ request }) => {
				const authorization = request.headers.get('Authorization');
				authHeaders.push(authorization);

				return authorization === 'Bearer access-2'
					? HttpResponse.json({ status: 'success', data: { events: [] } })
					: HttpResponse.json({ status: 'fail', message: 'jwt expired' }, { status: 401 });
			}),
			http.post(apiUrl('/auth/refresh'), () =>
				HttpResponse.json({ status: 'success', data: { accessToken: 'access-2' } }),
			),
		);
		renderApp('/home');

		await screen.findByText('Nie znaleziono wydarzeń');
		const result = { authHeaders, storedToken: getItemSessionStorage('token') };
		const expected = { authHeaders: ['Bearer access-1', 'Bearer access-2'], storedToken: 'access-2' };

		expect(result).toEqual(expected);
	});
});
