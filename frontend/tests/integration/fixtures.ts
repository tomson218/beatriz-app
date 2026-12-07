import { http, HttpResponse } from 'msw';
import type { EventDto } from '@beatriz/shared/events';
import { apiUrl, server } from '../helpers/server';

export const USER = { _id: 'user-1', name: 'Jan', email: 'jan@example.com', role: 'user' };

const eventFixture = (overrides: Partial<EventDto>): EventDto =>
	({
		_id: 'event-1',
		name: 'Koncert Rockowy',
		type: 'concert',
		date: new Date('2027-03-01T20:00:00.000Z'),
		image: 'event-1.jpg',
		star: ['Zespół X'],
		description: 'Wielki koncert w hali.',
		prices: { normal: 90, VIP: 270, child: 45 },
		sectors: ['A', 'B'],
		seatRequired: true,
		...overrides,
	}) as EventDto;

/** Event with numbered seats (goes through the seat plan). */
export const SEATED_EVENT = eventFixture({});

/** Event without numbered seats (the user only picks how many tickets of each type). */
export const STANDING_EVENT = eventFixture({
	_id: 'event-2',
	name: 'Festiwal Lata',
	type: 'festival',
	date: new Date('2027-06-10T18:00:00.000Z'),
	image: 'event-2.jpg',
	star: ['DJ Y'],
	seatRequired: false,
});

export const EVENTS = [SEATED_EVENT, STANDING_EVENT];

/** Stores the session the app keeps after a login (access token + user id). */
export const seedLoggedInUser = () => {
	sessionStorage.setItem('token', JSON.stringify('access-1'));
	sessionStorage.setItem('user-id', JSON.stringify(USER._id));
};

/** Endpoints that every page behind the login needs: the user (navbar, `ProtectedRoutes`) and events. */
export const mockAppApi = ({ favourites = [] as EventDto[] } = {}) => {
	server.use(
		http.get(apiUrl('/users/:id'), () => HttpResponse.json({ status: 'success', data: { user: USER } })),
		http.get(apiUrl('/events'), () => HttpResponse.json({ status: 'success', data: { events: EVENTS } })),
		http.get(apiUrl('/events/:eventId'), ({ params }) => {
			const event = EVENTS.find(({ _id }) => _id === params.eventId);

			return event
				? HttpResponse.json({ status: 'success', data: { event } })
				: HttpResponse.json({ status: 'fail', message: 'No event found' }, { status: 404 });
		}),
		http.get(apiUrl('/users/me/favourites'), () =>
			HttpResponse.json({ status: 'success', data: { events: favourites } }),
		),
	);
};
