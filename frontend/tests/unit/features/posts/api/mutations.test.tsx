import { act, waitFor } from '@testing-library/react';
import toast from 'react-hot-toast';
import useAddPostToForumMutation from '@/features/posts/api/mutations/useAddPostToForumMutation';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

describe('posts API mutations', () => {
	beforeEach(() => {
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	describe('useAddPostToForumMutation', () => {
		it("posts the message to the event's forum and refreshes the posts", async () => {
			const refetch = vi.fn();
			const requests = mockEndpoint('post', '/events/event-1/posts', {
				body: { status: 'success', data: { post: { _id: 'post-1' } } },
				status: 201,
			});
			const { result: hook } = renderQueryHook(() => useAddPostToForumMutation(refetch));

			act(() => hook.current.mutate({ eventId: 'event-1', message: 'Do zobaczenia!' }));
			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				body: requests[0].body,
				refetchCalls: refetch.mock.calls.length,
				toast: vi.mocked(toast.success).mock.calls[0][0],
			};
			const expected = {
				body: { message: 'Do zobaczenia!' },
				refetchCalls: 1,
				toast: 'Pomyślnie dodano post na forum',
			};

			expect(result).toEqual(expected);
		});

		it('does not refresh and shows an error when the post is rejected', async () => {
			const refetch = vi.fn();
			mockEndpoint('post', '/events/event-1/posts', { body: { status: 'fail' }, status: 400 });
			const { result: hook } = renderQueryHook(() => useAddPostToForumMutation(refetch));

			act(() => hook.current.mutate({ eventId: 'event-1', message: '' }));
			await waitFor(() => expect(hook.current.isError).toBe(true));
			const result = { refetchCalls: refetch.mock.calls.length, toast: vi.mocked(toast.error).mock.calls[0][0] };
			const expected = { refetchCalls: 0, toast: 'Nie udało się dodać posta na forum' };

			expect(result).toEqual(expected);
		});
	});
});
