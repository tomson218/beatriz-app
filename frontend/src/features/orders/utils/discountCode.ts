import type { CartTicket } from '@beatriz/shared/orders';

/** Returns the discount code applied to the cart. The server calculates the prices and the discount anyway. */
export const getStoredDiscountCode = (): string | undefined => {
	try {
		const storedCode: unknown = JSON.parse(sessionStorage.getItem('code') ?? 'null');

		return typeof storedCode === 'string' && storedCode ? storedCode : undefined;
	} catch {
		return undefined;
	}
};

/** Returns a copy of the order with every ticket price lowered by `discount` (e.g. 0.2 = 20% off). */
export const applyDiscount = (order: CartTicket[], discount: number): CartTicket[] => {
	return order.map(ticket => {
		const discountedPrice = ticket.price * (1 - discount);
		return { ...ticket, price: discountedPrice };
	});
};
