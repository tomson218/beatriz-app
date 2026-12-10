import type { CartTicket } from '@beatriz/shared/orders';

/** Sum of the ticket prices in the cart (prices already include any applied discount). */
export const getOrderTotal = (order: readonly CartTicket[]): number =>
	order.reduce((sum, item) => sum + (item?.price ?? 0), 0);
