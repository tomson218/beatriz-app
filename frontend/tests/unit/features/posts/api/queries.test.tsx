import { waitFor } from '@testing-library/react';
import useGetPostsByEventIdQuery from '@/features/posts/api/queries/useGetPostsByEventIdQuery';
import { queryKeys } from '@/shared/api/queryKeys';
import { mockEndpoint, renderQueryHook } from '../../../../helpers/renderQueryHook';

const POST = {
	_id: 'post-1',
	message: 'Ktoś jedzie z Krakowa?',
	user: { _id: 'user-1', username: 'jan', email: 'jan@example.com', photo: 'default.jpg' },
};

describe('posts API queries', () => {
	describe('useGetPostsByEventIdQuery', () => {
		it("returns the event's forum posts and caches them per event", async () => {
			const requests = mockEndpoint('get', '/events/event-1/posts', {
				body: { status: 'success', data: { posts: [POST] } },
			});
			const { result: hook, queryClient } = renderQueryHook(() => useGetPostsByEventIdQuery('event-1'));

			await waitFor(() => expect(hook.current.isSuccess).toBe(true));
			const result = {
				data: hook.current.data,
				cached: queryClient.getQueryData(queryKeys.posts.byEvent('event-1')),
				path: requests[0].path,
			};
			const expected = { data: [POST], cached: [POST], path: '/events/event-1/posts' };

			expect(result).toEqual(expected);
		});
	});
});
