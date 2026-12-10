import { getPriceMultiplier, applyPriceMultiplier } from './discounts.ts';
import { validatePositiveNumber } from './validateNumbers.ts';
import { AppError } from './appError.ts';
import { SECTORS } from '@beatriz/shared/enums/sectors';
import { BLOCK_TYPES } from '@beatriz/shared/enums/blockTypes';
import { TICKET_TYPES } from '@beatriz/shared/enums/ticketTypes';
import { COUNT_SEAT } from '@beatriz/shared/constants/hallCapacity';
import type { SectorName, TicketType, BlockType } from '@beatriz/shared/tickets';
import type { Event } from '@beatriz/shared/events';
import type { CartTicket } from '@beatriz/shared/orders';

const MAX_TICKETS_PER_ORDER = 20;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const SEAT_REGEX = /^\d+$/;
const IMAGE_URL_REGEX = /^https?:\/\//;

export type RequestedTicket = Pick<CartTicket, 'eventId' | 'type' | 'block'> & {
	sector: SectorName;
	seating: string;
	images: string[];
};

export type CheckoutEvent = Pick<Event, 'name' | 'date' | 'sectors' | 'seatRequired'> & {
	prices: Record<string, number>;
};

export type CheckoutItem = RequestedTicket & Pick<CheckoutEvent, 'name' | 'date'> & Pick<CartTicket, 'price'>;

const isTicketType = (value: unknown): value is TicketType => {
	return TICKET_TYPES.includes(value as TicketType);
};

const isSector = (value: unknown): value is SectorName => {
	return SECTORS.includes(value as SectorName);
};

const isBlock = (value: unknown): value is BlockType => {
	return BLOCK_TYPES.includes(value as BlockType);
};

const isEmptySeating = (seating: unknown): boolean => {
	return seating === undefined || seating === null || seating === '';
};

const parseSeating = (seating: unknown, position: string): string => {
	if (isEmptySeating(seating)) {
		return '';
	}

	const seatText = String(seating);
	const seatNumber = Number(seatText);
	const isValidSeat = SEAT_REGEX.test(seatText) && seatNumber >= 1 && seatNumber <= COUNT_SEAT;

	if (!isValidSeat) {
		throw new AppError(`${position}: nieprawidłowe miejsce`, 400);
	}
	return seatText;
};

const parseImages = (images: unknown): string[] => {
	if (!Array.isArray(images)) {
		return [];
	}

	const imageUrls = images.filter(image => typeof image === 'string' && IMAGE_URL_REGEX.test(image));
	return imageUrls.slice(0, 1);
};

const parseRequestedTicket = (rawProduct: unknown, position: string): RequestedTicket => {
	if (typeof rawProduct !== 'object' || rawProduct === null) {
		throw new AppError(`${position}: nieprawidłowe dane`, 400);
	}

	const product = rawProduct as Record<string, unknown>;

	if (typeof product.eventId !== 'string' || !OBJECT_ID_REGEX.test(product.eventId)) {
		throw new AppError(`${position}: nieprawidłowe wydarzenie`, 400);
	}
	if (!isTicketType(product.type)) {
		throw new AppError(`${position}: nieprawidłowy typ biletu`, 400);
	}
	if (!isSector(product.sector)) {
		throw new AppError(`${position}: nieprawidłowy sektor`, 400);
	}
	if (!isBlock(product.block)) {
		throw new AppError(`${position}: nieprawidłowa strefa`, 400);
	}

	return {
		eventId: product.eventId,
		type: product.type,
		sector: product.sector,
		block: product.block,
		seating: parseSeating(product.seating, position),
		images: parseImages(product.images),
	};
};

const getSeatKey = (ticket: RequestedTicket): string => {
	return `${ticket.eventId}|${ticket.sector}|${ticket.block}|${Number(ticket.seating)}`;
};

export const parseRequestedTickets = (products: unknown): RequestedTicket[] => {
	if (!Array.isArray(products) || products.length === 0 || products.length > MAX_TICKETS_PER_ORDER) {
		throw new AppError(`Zamówienie musi zawierać od 1 do ${MAX_TICKETS_PER_ORDER} biletów`, 400);
	}

	const takenSeatKeys = new Set<string>();

	return products.map((rawProduct, index) => {
		const position = `Bilet ${index + 1}`;
		const ticket = parseRequestedTicket(rawProduct, position);

		if (ticket.seating !== '') {
			const seatKey = getSeatKey(ticket);

			if (takenSeatKeys.has(seatKey)) {
				throw new AppError(`${position}: to samo miejsce zostało wybrane dwa razy`, 400);
			}
			takenSeatKeys.add(seatKey);
		}

		return ticket;
	});
};

const priceTicket = (ticket: RequestedTicket, event: CheckoutEvent | undefined, position: string): CheckoutItem => {
	if (!event) {
		throw new AppError(`${position}: nie znaleziono wydarzenia`, 404);
	}
	if (new Date(event.date).getTime() <= Date.now()) {
		throw new AppError(`${position}: wydarzenie już się odbyło`, 400);
	}
	if (!event.sectors.includes(ticket.sector)) {
		throw new AppError(`${position}: sektor ${ticket.sector} nie jest dostępny dla tego wydarzenia`, 400);
	}
	if (event.seatRequired && ticket.seating === '') {
		throw new AppError(`${position}: to wydarzenie wymaga wyboru miejsca`, 400);
	}

	const prices = applyPriceMultiplier(getPriceMultiplier(event.date), event.prices);
	const price = prices[ticket.type];

	validatePositiveNumber(price, `Cena biletu "${event.name}"`);

	return { ...ticket, name: event.name, date: event.date, price };
};

export const priceTickets = (tickets: RequestedTicket[], events: Map<string, CheckoutEvent>): CheckoutItem[] => {
	return tickets.map((ticket, index) => {
		const position = `Bilet ${index + 1}`;
		const event = events.get(ticket.eventId);

		return priceTicket(ticket, event, position);
	});
};

export const applyDiscount = (items: CheckoutItem[], value: number): CheckoutItem[] => {
	return items.map(item => {
		const discountedPrice = Math.round(item.price * (1 - value) * 100) / 100;
		return { ...item, price: discountedPrice };
	});
};

export const toStripeAmount = (price: number): number => Math.round(price * 100);
