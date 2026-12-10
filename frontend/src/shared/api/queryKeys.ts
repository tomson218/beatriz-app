import type { BlockType } from '@beatriz/shared/tickets';

/**
 * TanStack Query keys, one place for all of them.
 * A key starting with `['orders']` is refreshed by `invalidateQueries({ queryKey: queryKeys.orders.all })`.
 */
export const queryKeys = {
	events: {
		list: () => ['events', 'list'],
		detail: (eventId: string) => ['events', 'detail', eventId],
	},

	users: {
		detail: (userId: string) => ['users', 'detail', userId],
	},

	favourites: {
		list: () => ['favourites', 'list'],
	},

	posts: {
		byEvent: (eventId: string) => ['posts', eventId],
	},

	orders: {
		all: ['orders'],
		byUser: (userId: string) => ['orders', userId],
		pending: () => ['orders', 'pending'],
	},

	tickets: {
		byUser: (userId: string) => ['tickets', userId],
	},

	occupiedSeats: {
		bySector: (eventId: string, sector: string, block: BlockType) => ['occupied-seats', eventId, sector, block],
	},
};
