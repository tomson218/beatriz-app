import type { CartTicket } from '#types/orders';

/**
 * The server treats `products` only as a list of what the client wants to buy:
 * prices in this field are ignored and calculated from the database.
 */
export interface CreateCheckoutSessionRequest {
	products: CartTicket[];
	discountCode?: string;
}

export interface CreateCheckoutSessionResponse {
	url?: string;
	error?: string;
}
