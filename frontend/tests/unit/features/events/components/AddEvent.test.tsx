import { http, HttpResponse } from 'msw';
import { fireEvent, screen } from '@testing-library/react';
import AddEvent from '@/features/events/components/AddEvent/AddEvent';
import instance from '@/shared/api/apiConfig';
import { renderWithProviders } from '../../../../helpers/render';
import { apiUrl, server } from '../../../../helpers/server';

describe('AddEvent', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	it('sends every field under the multipart key the backend reads', async () => {
		server.use(http.post(apiUrl('/events'), () => HttpResponse.json({ status: 'success', data: { event: {} } })));
		// MSW cannot read jsdom's FormData, so the call is spied on (it still goes through to the handler).
		const post = vi.spyOn(instance, 'post');
		const { user } = renderWithProviders(<AddEvent />);

		await user.type(screen.getByLabelText('Opis'), 'Opis koncertu');
		await user.type(screen.getByLabelText('Data'), '2026-12-24T20:00');
		await user.type(screen.getByLabelText('Gwiazdy'), 'Zespół A');
		await user.type(screen.getByLabelText('Nazwa'), 'Koncert');
		await user.upload(screen.getByLabelText('Zdjęcie'), new File(['img'], 'poster.jpg', { type: 'image/jpeg' }));
		await user.click(screen.getByText('B'));
		await user.click(screen.getByText('A'));
		await user.click(screen.getByLabelText('Miejsce siedzące wymagane:'));
		await user.type(screen.getByLabelText('Normalny'), '100');
		await user.type(screen.getByLabelText('VIP'), '300');
		await user.type(screen.getByLabelText('Dziecięcy'), '50');
		// jsdom keeps a `required` file input invalid even after `upload`, so the form is submitted directly.
		fireEvent.submit(screen.getByRole('button', { name: 'Dodaj' }).closest('form')!);
		await vi.waitFor(() => expect(post).toHaveBeenCalled());

		const [uri, body] = post.mock.calls[0];
		const { image, ...textFields } = Object.fromEntries(body as FormData);
		// jsdom leaves files added by `upload` out of `new FormData(form)`; a browser sends the chosen file here.
		const result = { uri, hasImage: image !== undefined, fields: textFields };
		const expected = {
			uri: '/events',
			hasImage: true,
			fields: {
				description: 'Opis koncertu',
				date: '2026-12-24T20:00',
				star: 'Zespół A',
				name: 'Koncert',
				seatRequired: 'true',
				normal: '100',
				vip: '300',
				child: '50',
				sectors: 'A,B',
				type: 'concert',
			},
		};

		expect(result).toEqual(expected);
	});
});
