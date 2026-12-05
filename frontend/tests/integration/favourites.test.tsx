import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import type { EventDto } from '@beatriz/shared/events';
import { apiUrl, server } from '../helpers/server';
import { currentUrl, renderApp } from '../helpers/renderApp';
import { EVENTS, mockAppApi, seedLoggedInUser, STANDING_EVENT } from './fixtures';

/** A fake backend list of favourites, so adding on one page shows up on the next one. */
const mockFavouritesApi = (favourites: EventDto[]) => {
	mockAppApi({ favourites });
	server.use(
		http.post(apiUrl('/users/me/favourites'), async ({ request }) => {
			const { eventId } = (await request.json()) as { eventId: string };
			favourites.push(EVENTS.find(({ _id }) => _id === eventId)!);
			return HttpResponse.json({ status: 'success', data: { favourites: favourites.map(({ _id }) => _id) } });
		}),
		http.delete(apiUrl('/users/me/favourites/:eventId'), ({ params }) => {
			favourites.splice(
				favourites.findIndex(({ _id }) => _id === params.eventId),
				1,
			);
			return new HttpResponse(null, { status: 204 });
		}),
	);
};

const eventNamesOnPage = () =>
	screen.queryAllByRole('article').map(article => within(article).getByRole('heading').textContent);

describe('Favourite events (integration)', { timeout: 20_000 }, () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		seedLoggedInUser();
	});

	it('adds an event to favourites on the home page and shows it on the favourites page', async () => {
		const favourites: EventDto[] = [];
		mockFavouritesApi(favourites);
		const { user } = renderApp('/home');

		const card = await screen.findByRole('article', { name: 'Wydarzenie Festiwal Lata' });
		await user.click(within(card).getByRole('button', { name: 'Dodaj do ulubionych' }));
		await screen.findByText('Pomyślnie dodano wydarzenie do ulubionych');
		await user.click(screen.getByRole('link', { name: 'Ulubione' }));
		await screen.findByRole('heading', { name: 'Oto Twoje ulubione wydarzenia' });
		const result = { url: currentUrl(), events: eventNamesOnPage() };
		const expected = { url: '/favourite', events: ['Festiwal Lata'] };

		expect(result).toEqual(expected);
	});

	it('removes an event on the favourites page and the home page no longer marks it', async () => {
		const favourites: EventDto[] = [STANDING_EVENT];
		mockFavouritesApi(favourites);
		const { user } = renderApp('/favourite');

		const card = await screen.findByRole('article', { name: 'Wydarzenie Festiwal Lata' });
		await user.click(within(card).getByRole('button', { name: 'Usuń z ulubionych' }));
		await vi.waitFor(() => expect(eventNamesOnPage()).toEqual([]));
		await user.click(screen.getByRole('link', { name: 'Strona główna' }));
		const homeCard = await screen.findByRole('article', { name: 'Wydarzenie Festiwal Lata' });
		const result = within(homeCard)
			.getByRole('button', { name: /ulubionych/ })
			.getAttribute('aria-label');
		const expected = 'Dodaj do ulubionych';

		expect(result).toBe(expected);
	});

	it('marks an event as favourite from its details page', async () => {
		const favourites: EventDto[] = [];
		mockFavouritesApi(favourites);
		const { user } = renderApp('/home');

		const card = await screen.findByRole('article', { name: 'Wydarzenie Koncert Rockowy' });
		await user.click(within(card).getByRole('link', { name: 'Szczegóły' }));
		await user.click(await screen.findByRole('button', { name: 'Dodaj do ulubionych' }));
		await screen.findByRole('button', { name: 'Usuń z ulubionych' });
		const result = { url: currentUrl(), favourites: favourites.map(({ _id }) => _id) };
		const expected = { url: '/event-details/event-1', favourites: ['event-1'] };

		expect(result).toEqual(expected);
	});
});
