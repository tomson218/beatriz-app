import { http, HttpResponse } from 'msw';
import { screen } from '@testing-library/react';
import Seats from '@/features/tickets/pages/Seats/Seats';
import { renderWithProviders } from '../../../../helpers/render';
import { apiUrl, server } from '../../../../helpers/server';

const SEATS_ROUTE = '/seats?eventId=event-1&sector=A&block=blue';

const EVENT = { _id: 'event-1', name: 'Koncert', date: '2027-03-01T19:00:00.000Z', prices: { normal: 120 } };

const renderSeats = (route = SEATS_ROUTE) => {
	server.use(
		http.get(apiUrl('/events/event-1/occupied-seats'), () =>
			HttpResponse.json({ data: { occupiedSeats: [2, 5] } }),
		),
		http.get(apiUrl('/events/event-1'), () => HttpResponse.json({ data: { event: EVENT } })),
	);

	return renderWithProviders(<Seats />, { route });
};

const seat = (number: number) =>
	screen.getByRole('button', { name: new RegExp(`^Miejsce ${number}( \\(zajęte\\))?$`) });

describe('Seats page', () => {
	it('shows 100 seats and disables the occupied ones', async () => {
		renderSeats();

		await screen.findByRole('heading', { name: /Wybierz miejsca/ });
		const result = {
			occupied: [seat(2).hasAttribute('disabled'), seat(5).hasAttribute('disabled')],
			free: seat(3).hasAttribute('disabled'),
		};
		const expected = { occupied: [true, true], free: false };

		expect(result).toEqual(expected);
		expect(screen.getAllByRole('button', { name: /^Miejsce \d+/ })).toHaveLength(100);
	});

	it('selects and deselects seats and keeps them in the URL', async () => {
		const { user } = renderSeats();
		await screen.findByRole('heading', { name: /Wybierz miejsca/ });

		await user.click(seat(7));
		await user.click(seat(3));
		await user.click(seat(10));
		await user.click(seat(7));
		const result = {
			pressed: [seat(3), seat(7), seat(10)].map(button => button.getAttribute('aria-pressed')),
			info: screen.getByText('Wybrano miejsca:').textContent,
			location: screen.getByTestId('location').textContent,
		};
		const expected = {
			pressed: ['true', 'false', 'true'],
			info: 'Wybrano miejsca: 3, 10',
			location: '/seats?eventId=event-1&sector=A&block=blue&seats=3,10',
		};

		expect(result).toEqual(expected);
	});

	it('restores selected seats from the URL', async () => {
		renderSeats(`${SEATS_ROUTE}&seats=4,9`);

		await screen.findByRole('heading', { name: /Wybierz miejsca/ });
		const result = screen.getByText('Wybrano miejsca:').textContent;
		const expected = 'Wybrano miejsca: 4, 9';

		expect(result).toBe(expected);
	});

	it('shows the event and the price of the selected seats', async () => {
		renderSeats(`${SEATS_ROUTE}&seats=4,9,10`);

		const result = (await screen.findByText(/^3 × /)).textContent;
		const expected = '3 × 120.00 PLN = 360.00 PLN';

		expect(result).toBe(expected);
		expect(screen.getByText('Koncert')).toBeInTheDocument();
	});

	it('drops taken and unknown seats from the URL and says which', async () => {
		const { user } = renderSeats(`${SEATS_ROUTE}&seats=2,4,250`);

		const notice = (await screen.findByText(/^Tych miejsc/)).textContent;
		const info = screen.getByText('Wybrano miejsca:').textContent;
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		const result = { notice, info, location: screen.getByTestId('location').textContent };
		const expected = {
			notice: 'Tych miejsc nie można wybrać: 2, 250. Wybierz inne z planu.',
			info: 'Wybrano miejsca: 4',
			location: '/ticket-choice?eventId=event-1&sector=A&block=blue&seats=4',
		};

		expect(result).toEqual(expected);
	});

	it('offers a retry when the seats cannot be loaded', async () => {
		const { user } = renderSeats();
		server.use(
			http.get(
				apiUrl('/events/event-1/occupied-seats'),
				() => HttpResponse.json({ status: 'error', message: 'fail' }, { status: 500 }),
				{ once: true },
			),
		);

		await user.click(await screen.findByRole('button', { name: 'Spróbuj ponownie' }));
		const result = await screen.findByRole('heading', { name: /Wybierz miejsca/ });

		expect(result).toBeInTheDocument();
	});

	it('warns when the user tries to continue without choosing a seat', async () => {
		const { user } = renderSeats();

		await user.click(await screen.findByRole('button', { name: 'Przejdź do wyboru biletów' }));
		const result = await screen.findByRole('dialog', { name: 'Brak wybranego miejsca!!!' });

		expect(result).toBeInTheDocument();
	});

	it('goes to the ticket choice with the selected seats sorted', async () => {
		const { user } = renderSeats();
		await screen.findByRole('heading', { name: /Wybierz miejsca/ });

		await user.click(seat(12));
		await user.click(seat(4));
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		const result = screen.getByTestId('location').textContent;
		const expected = '/ticket-choice?eventId=event-1&sector=A&block=blue&seats=4,12';

		expect(result).toBe(expected);
	});
});
