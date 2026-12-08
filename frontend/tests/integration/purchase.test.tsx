import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import type { CartTicket } from '@beatriz/shared/orders';
import { apiUrl, server } from '../helpers/server';
import { currentUrl, renderApp } from '../helpers/renderApp';
import { mockAppApi, seedLoggedInUser } from './fixtures';

interface OrderRequestBody {
	products: CartTicket[];
	discountCode?: string;
}

/** Fields of a cart item that the server needs to book a ticket. */
const bookingOf = ({ eventId, sector, block, seating, price, type }: CartTicket) => ({
	eventId,
	sector,
	block,
	seating,
	price,
	type,
});

const totalText = () => screen.getByText(/Łączna kwota do zapłaty/).textContent;

/** Home → event details → hall sector → block, i.e. the steps every purchase starts with. */
const goToBlock = async (user: UserEvent, eventName: string, sector: string, block: string) => {
	const card = await screen.findByRole('article', { name: `Wydarzenie ${eventName}` });
	await user.click(within(card).getByRole('link', { name: 'Szczegóły' }));
	await user.click(await screen.findByRole('link', { name: 'Wybierz sektor hali' }));
	await screen.findByRole('heading', { name: 'Wybierz odpowiedni sektor hali' });
	await user.click(screen.getByText(sector, { selector: '[id^="sector-"]' }));
	await user.click(screen.getByRole('button', { name: 'Wybierz strefę' }));
	await screen.findByRole('heading', { name: 'Wybierz strefę' });
	await user.click(screen.getByRole('button', { name: block }));
};

// Each test walks through several pages, so it takes longer than the default 5 s.
describe('Ticket purchase (integration)', { timeout: 20_000 }, () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
		vi.spyOn(console, 'error').mockImplementation(() => {});
		seedLoggedInUser();
		mockAppApi();
	});

	it('buys two numbered seats with a discount code, pays offline and sees the order in the history', async () => {
		let orderRequest: OrderRequestBody | undefined;
		const orders: unknown[] = [];
		server.use(
			http.get(apiUrl('/events/:eventId/occupied-seats'), () =>
				HttpResponse.json({ status: 'success', data: { occupiedSeats: [2, 5] } }),
			),
			http.post(apiUrl('/discount-codes/apply'), () =>
				HttpResponse.json({ status: 'success', data: { discount: 0.2 } }),
			),
			http.post(apiUrl('/orders'), async ({ request }) => {
				orderRequest = (await request.json()) as OrderRequestBody;
				const order = {
					_id: 'order-1',
					status: 'pending',
					totalAmount: 144,
					currency: 'PLN',
					date: '2026-12-05T10:00:00.000Z',
					expiresAt: '2026-12-07T10:00:00.000Z',
					tickets: [],
				};
				orders.push(order);
				return HttpResponse.json({ status: 'success', data: { order } }, { status: 201 });
			}),
			http.get(apiUrl('/users/me/orders'), () => HttpResponse.json({ status: 'success', data: { orders } })),
		);
		const { user } = renderApp('/home');

		await goToBlock(user, 'Koncert Rockowy', 'A', 'Niebieska strefa');
		await user.click(screen.getByRole('button', { name: 'Wybierz konkretne miejsce' }));
		await screen.findByRole('heading', { name: /Wybierz miejsca/ });
		await user.click(screen.getByRole('button', { name: 'Miejsce 7' }));
		await user.click(screen.getByRole('button', { name: 'Miejsce 3' }));
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		await screen.findByRole('heading', { name: 'Wybór typu biletów' });
		const ticketChoiceTotal = totalText();
		await user.click(screen.getByRole('button', { name: 'Przejdź do podsumowania' }));
		await screen.findByRole('heading', { name: 'Podsumowanie Zamówienia' });
		const summaryTotal = totalText();
		await user.type(screen.getByLabelText('Podaj kod zniżkowy:'), 'PROMO20');
		await user.click(screen.getByRole('button', { name: 'Użyj kodu' }));
		await screen.findByText('Łączna kwota do zapłaty: 144.00 PLN');
		await user.click(screen.getByRole('button', { name: 'Zapłać offline' }));
		await screen.findByRole('heading', { name: 'Historia zamówień' });
		const result = {
			ticketChoiceTotal,
			summaryTotal,
			products: orderRequest?.products.map(bookingOf),
			discountCode: orderRequest?.discountCode,
			url: currentUrl(),
			orderStatus: screen.getByText('Oczekuje na potwierdzenie wpłaty').textContent,
			storedCode: sessionStorage.getItem('code'),
		};
		const ticket = { eventId: 'event-1', sector: 'A', block: 'blue', price: 72, type: 'normal' };
		const expected = {
			ticketChoiceTotal: 'Łączna kwota do zapłaty: 180.00 PLN',
			summaryTotal: 'Łączna kwota do zapłaty: 180.00 PLN',
			products: [
				{ ...ticket, seating: '3' },
				{ ...ticket, seating: '7' },
			],
			discountCode: 'PROMO20',
			url: '/user-orders',
			orderStatus: 'Oczekuje na potwierdzenie wpłaty',
			storedCode: null,
		};

		expect(result).toEqual(expected);
		expect(screen.getByText('Zamówienie nr order-1')).toBeInTheDocument();
	});

	it('does not let the user book a seat that is already taken', async () => {
		server.use(
			http.get(apiUrl('/events/:eventId/occupied-seats'), () =>
				HttpResponse.json({ status: 'success', data: { occupiedSeats: [2, 5] } }),
			),
		);
		const { user } = renderApp('/home');

		await goToBlock(user, 'Koncert Rockowy', 'B', 'Zielona strefa');
		await user.click(screen.getByRole('button', { name: 'Wybierz konkretne miejsce' }));
		await user.click(await screen.findByRole('button', { name: 'Miejsce 2 (zajęte)' }));
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		const result = {
			dialog: (await screen.findByRole('dialog', { name: 'Brak wybranego miejsca!!!' })) !== null,
			url: currentUrl(),
		};
		const expected = { dialog: true, url: '/seats?eventId=event-1&sector=B&block=green' };

		expect(result).toEqual(expected);
	});

	it('stays on the summary when a seat was taken in the meantime', async () => {
		server.use(
			http.get(apiUrl('/events/:eventId/occupied-seats'), () =>
				HttpResponse.json({ status: 'success', data: { occupiedSeats: [] } }),
			),
			http.post(apiUrl('/orders'), () =>
				HttpResponse.json({ status: 'fail', message: 'Seat already taken' }, { status: 409 }),
			),
		);
		const { user } = renderApp('/home');

		await goToBlock(user, 'Koncert Rockowy', 'A', 'Żółta strefa');
		await user.click(screen.getByRole('button', { name: 'Wybierz konkretne miejsce' }));
		await user.click(await screen.findByRole('button', { name: 'Miejsce 1' }));
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		await user.click(await screen.findByRole('button', { name: 'Przejdź do podsumowania' }));
		await user.click(await screen.findByRole('button', { name: 'Zapłać offline' }));
		await screen.findByText('Wybrane miejsce jest już zajęte');
		const result = currentUrl();
		const expected = '/summary?eventId=event-1';

		expect(result).toBe(expected);
	});

	it('buys tickets without numbered seats and sends the cart to Stripe checkout', async () => {
		let checkoutRequest: OrderRequestBody | undefined;
		server.use(
			http.post(apiUrl('/checkout-sessions'), async ({ request }) => {
				checkoutRequest = (await request.json()) as OrderRequestBody;
				// No URL, so the test does not leave the app (jsdom cannot open the Stripe page).
				return HttpResponse.json({ url: null });
			}),
		);
		const { user } = renderApp('/home');

		await goToBlock(user, 'Festiwal Lata', 'B', 'Czarna strefa');
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		await screen.findByRole('heading', { name: 'Wybór typu biletów' });
		const totalSection = screen.getByRole('heading', { name: 'Wybierz liczbę biletów' }).closest('article')!;
		await user.click(within(totalSection).getByRole('button', { name: 'Zwiększ' }));
		const childSection = screen.getByText('Dziecięcy: 45 PLN').closest('article')!;
		await user.click(within(childSection).getByRole('button', { name: 'Zwiększ' }));
		const ticketChoiceTotal = totalText();
		await user.click(screen.getByRole('button', { name: 'Przejdź do podsumowania' }));
		await screen.findByRole('heading', { name: 'Podsumowanie Zamówienia' });
		await user.click(screen.getByRole('button', { name: 'Zapłać teraz' }));
		await vi.waitFor(() => expect(checkoutRequest).toBeDefined());
		const result = {
			ticketChoiceTotal,
			summaryTotal: totalText(),
			products: checkoutRequest?.products.map(bookingOf),
			discountCode: checkoutRequest?.discountCode,
		};
		const ticket = { eventId: 'event-2', sector: 'B', block: 'black', seating: undefined };
		const expected = {
			ticketChoiceTotal: 'Łączna kwota do zapłaty: 135.00 PLN',
			summaryTotal: 'Łączna kwota do zapłaty: 135.00 PLN',
			products: [
				{ ...ticket, price: 90, type: 'normal' },
				{ ...ticket, price: 45, type: 'child' },
			],
			discountCode: undefined,
		};

		expect(result).toEqual(expected);
	});

	it('blocks the summary while the ticket types do not add up to the number of tickets', async () => {
		const { user } = renderApp('/home');

		await goToBlock(user, 'Festiwal Lata', 'A', 'Czarna strefa');
		await user.click(screen.getByRole('button', { name: 'Przejdź do wyboru biletów' }));
		await screen.findByRole('heading', { name: 'Wybór typu biletów' });
		const totalSection = screen.getByRole('heading', { name: 'Wybierz liczbę biletów' }).closest('article')!;
		await user.click(within(totalSection).getByRole('button', { name: 'Zwiększ' }));
		const normalSection = screen.getByText('Normalny: 90 PLN').closest('article')!;
		await user.click(within(normalSection).getByRole('button', { name: 'Zmniejsz' }));
		await user.click(screen.getByRole('button', { name: 'Przejdź do podsumowania' }));
		const result = {
			dialog: (await screen.findByRole('dialog', { name: 'Błąd!' })) !== null,
			url: currentUrl(),
		};
		const expected = { dialog: true, url: '/ticket-choice?eventId=event-2&sector=A&block=black' };

		expect(result).toEqual(expected);
	});
});
