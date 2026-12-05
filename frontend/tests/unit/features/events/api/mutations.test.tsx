import { act, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import useAddEventToFavouriteMutation from '@/features/events/api/mutations/useAddEventToFavouriteMutation';
import useRemoveEventFromFavouriteMutation from '@/features/events/api/mutations/useRemoveEventFromFavouriteMutation';
import useAddNewEventMutation from '@/features/events/api/mutations/useAddNewEventMutation';
import instance from '@/shared/api/apiConfig';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('events API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	describe('useAddEventToFavouriteMutation', () => {
		it('adds the event and refreshes the favourites', async () => {
			const refetch = vi.fn();
			const requests = mockEndpoint('post', '/users/me/favourites', {
				body: { status: 'success', data: { favourites: ['event-1'] } },
			});
			const { result: hook } = renderQueryHook(() => useAddEventToFavouriteMutation(refetch));

			act(() => hook.current.mutate('event-1'));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				body: requests[0].body,
				refetchCalls: refetch.mock.calls.length,
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				body: { eventId: 'event-1' },
				refetchCalls: 1,
				toast: 'Pomyślnie dodano wydarzenie do ulubionych',
			};

			expect(result).toEqual(expected);
		});

		it('works without a refetch callback (event details page)', async () => {
			mockEndpoint('post', '/users/me/favourites', { body: { status: 'success', data: { favourites: [] } } });
			const { result: hook } = renderQueryHook(() => useAddEventToFavouriteMutation());

			act(() => hook.current.mutate('event-1'));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = hook.current.isSuccess;

			expect(result).toBe(true);
		});

		it('does not refresh and shows an error when adding fails', async () => {
			const refetch = vi.fn();
			mockEndpoint('post', '/users/me/favourites', { body: { status: 'fail' }, status: 400 });
			const { result: hook } = renderQueryHook(() => useAddEventToFavouriteMutation(refetch));

			act(() => hook.current.mutate('event-1'));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { refetchCalls: refetch.mock.calls.length, toast: vi.mocked(toast.error).mock.calls[0][0] };
			const expected = { refetchCalls: 0, toast: 'Nie udało się dodać wydarzenia do ulubionych' };

			expect(result).toEqual(expected);
		});
	});

	describe('useRemoveEventFromFavouriteMutation', () => {
		it('removes the event and refreshes the favourites', async () => {
			const refetch = vi.fn();
			const requests = mockEndpoint('delete', '/users/me/favourites/event-1', { status: 204 });
			const { result: hook } = renderQueryHook(() => useRemoveEventFromFavouriteMutation(refetch));

			act(() => hook.current.mutate('event-1'));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = { requests: requests.length, refetchCalls: refetch.mock.calls.length };
			const expected = { requests: 1, refetchCalls: 1 };

			expect(result).toEqual(expected);
		});

		it('does not refresh when removing fails', async () => {
			const refetch = vi.fn();
			mockEndpoint('delete', '/users/me/favourites/event-1', { body: { status: 'fail' }, status: 404 });
			const { result: hook } = renderQueryHook(() => useRemoveEventFromFavouriteMutation(refetch));

			act(() => hook.current.mutate('event-1'));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = refetch.mock.calls.length;
			const expected = 0;

			expect(result).toBe(expected);
		});
	});

	describe('useAddNewEventMutation', () => {
		it('sends the event form data to the API', async () => {
			// MSW cannot read jsdom's FormData, so the call is spied on (it still goes through to the handler).
			const post = vi.spyOn(instance, 'post');
			mockEndpoint('post', '/events', {
				body: { status: 'success', data: { event: { _id: 'event-3' } } },
				status: 201,
			});
			const formData = new FormData();
			formData.append('name', 'Nowy koncert');
			formData.append('seatRequired', 'true');
			const { result: hook } = renderQueryHook(() => useAddNewEventMutation());

			act(() => hook.current.mutate(formData));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const [path, body] = post.mock.calls[0];
			const result = {
				path,
				fields: Object.fromEntries(body as FormData),
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				path: '/events',
				fields: { name: 'Nowy koncert', seatRequired: 'true' },
				toast: 'Pomyślnie dodano wydarzenie',
			};

			expect(result).toEqual(expected);
		});

		it('shows an error when the event is rejected', async () => {
			mockEndpoint('post', '/events', { body: { status: 'fail', message: 'Invalid data' }, status: 400 });
			const { result: hook } = renderQueryHook(() => useAddNewEventMutation());

			act(() => hook.current.mutate(new FormData()));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = vi.mocked(toast.error).mock.calls[0][0];
			const expected = 'Nie udało się dodać wydarzenia';

			expect(result).toBe(expected);
		});
	});
});
