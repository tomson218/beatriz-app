import type { CartTicket } from '@beatriz/shared/orders';
import { getOrderTotal } from '@/features/orders/utils/orderTotal';

const ticket = (price: number): CartTicket => ({
	eventId: 'event-1',
	sector: 'A',
	block: 'blue',
	price,
	type: 'normal',
});

describe('getOrderTotal', () => {
	it('sums the ticket prices', () => {
		const result = getOrderTotal([ticket(100), ticket(50), ticket(12.5)]);
		const expected = 162.5;

		expect(result).toBe(expected);
	});

	it('returns 0 for an empty cart', () => {
		const result = getOrderTotal([]);

		expect(result).toBe(0);
	});
});
