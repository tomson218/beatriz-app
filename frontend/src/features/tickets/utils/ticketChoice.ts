import type { EventDto } from '@beatriz/shared/events';
import type { BlockType, TicketType } from '@beatriz/shared/tickets';
import type { CartTicket } from '@beatriz/shared/orders';
import { ASSET_BASE_URL } from '@/shared/api/apiConfig';
import { NO_SEAT, isNoSeatPlaceholder } from '@/features/tickets/utils/seats';

/** Ticket price for a seat (key: the seat number or NO_SEAT). */
export type SeatPrices = Record<string, number>;

type Prices = NonNullable<EventDto['prices']>;

interface TicketLocation {
	eventId: string;
	sector: string;
	block: BlockType;
}

/** Sprawdza czy pozycja zamówienia dotyczy danego miejsca (lub zamówienia bez miejsc, gdy seat to NO_SEAT). */
export const isOrderItemForSeat = (item: CartTicket, seat: string): boolean => {
	const isSameSeat = item?.seating === seat;
	const hasNoSeating = !item?.seating;
	const isNoSeatSelected = isNoSeatPlaceholder(seat);
	const isItemWithoutSeatMatching = hasNoSeating && isNoSeatSelected;

	return isSameSeat || isItemWithoutSeatMatching;
};

/** Ticket type that has the given price; defaults to `normal` (the server rejects an order without a type). */
export const getTicketTypeByPrice = (prices: Prices, value: number): TicketType => {
	const ticketType = Object.keys(prices).find(key => prices[key as TicketType] === value) as TicketType | undefined;

	return ticketType ?? 'normal';
};

/** Seats from the `seats` URL param ("4,12"); without seats a single NO_SEAT placeholder. */
export const parseSeatsParam = (seats: string | undefined): string[] => {
	const hasNoSeats = !seats || seats.trim() === '';

	return hasNoSeats ? [NO_SEAT] : seats.split(',');
};

/** Sets the price and ticket type of the cart ticket for `seat`. */
export const updateSeatPrice = (order: CartTicket[], seat: string, price: number, type: TicketType): CartTicket[] =>
	order.map(item => (isOrderItemForSeat(item, seat) ? { ...item, price, type } : item));

/** Every seat starts at the normal ticket price. */
export const getInitialSeatPrices = (event: EventDto, seats: string[]): SeatPrices =>
	Object.fromEntries(seats.map(seat => [seat, event.prices?.normal ?? 0]));

/** One cart ticket per seat, priced from `seatPrices` (or the normal price while that is still empty). */
export const buildSeatOrder = (
	event: EventDto,
	seats: string[],
	seatPrices: SeatPrices,
	{ eventId, sector, block }: TicketLocation,
): CartTicket[] =>
	seats.map(seat => {
		const seatPrice = seatPrices[seat] ?? event.prices?.normal ?? 0;

		return {
			eventId,
			sector,
			block,
			name: event.name,
			date: event.date,
			images: [`${ASSET_BASE_URL}/images/events/${event.image}`],
			seating: isNoSeatPlaceholder(seat) ? undefined : seat,
			price: seatPrice,
			type: getTicketTypeByPrice(event.prices ?? {}, seatPrice),
		};
	});
