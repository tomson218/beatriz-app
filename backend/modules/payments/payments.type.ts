import type { CheckoutItem } from '../../utils/checkout.ts';
import type { Event } from '@beatriz/shared/events';
import type { OrderTicket, Seating } from '@beatriz/shared/orders';

export interface CheckoutRequestBody {
	products: unknown;
	discountCode?: unknown;
}

export interface PreparedCheckout {
	items: CheckoutItem[];
	discountCode: string;
}

export type PdfTicket = Partial<Pick<Event, 'name' | 'date'>> &
	Pick<OrderTicket, 'price' | 'type'> & {
		seating?: Seating;
	};
