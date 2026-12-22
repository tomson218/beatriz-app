import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import RouteError from '@/app/pages/RouteError/RouteError';

const Crash = () => {
	throw new Error('boom');
};

describe('RouteError', () => {
	it('replaces a crashed page without showing the technical error', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const router = createMemoryRouter([
			{ errorElement: <RouteError />, children: [{ path: '/', element: <Crash /> }] },
		]);

		render(<RouterProvider router={router} />);
		const result = await screen.findByRole('heading', { name: 'Coś poszło nie tak' });

		expect(result).toBeInTheDocument();
		expect(screen.queryByText(/boom/)).not.toBeInTheDocument();
	});
});
