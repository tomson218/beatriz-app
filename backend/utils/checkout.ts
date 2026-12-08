import { getPriceMultiplier, applyPriceMultiplier } from './discounts.ts';
import { validatePositiveNumber } from './validateNumbers.ts';
import { AppError } from './appError.ts';
import { SECTORS } from '@beatriz/shared/enums/sectors';
import { BLOCK_TYPES } from '@beatriz/shared/enums/blockTypes';
import { TICKET_TYPES } from '@beatriz/shared/enums/ticketTypes';
import { COUNT_SEAT } from '@beatriz/shared/constants/hallCapacity';
import type { BlockType, SectorName, TicketType } from '@beatriz/shared/tickets';

/**
 * Cena biletu NIGDY nie pochodzi od klienta. Z żądania bierzemy wyłącznie to, CO klient chce kupić
 * (wydarzenie, typ biletu, sektor, strefa, miejsce), a cenę wyliczamy z danych wydarzenia w bazie.
 */

const MAX_TICKETS_PER_ORDER = 20;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const SEAT_REGEX = /^\d+$/;
const IMAGE_URL_REGEX = /^https?:\/\//;

export interface RequestedTicket {
	eventId: string;
	type: TicketType;
	sector: SectorName;
	block: BlockType;
	/** Pusty string oznacza bilet bez numerowanego miejsca. */
	seating: string;
	images: string[];
}

export interface CheckoutEvent {
	name: string;
	date: Date;
	prices: Record<string, number>;
	sectors: string[];
	seatRequired: boolean;
}

export interface CheckoutItem extends RequestedTicket {
	name: string;
	date: Date;
	price: number;
}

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

/** Numer miejsca jako string (`'12'`) albo `''` dla biletu bez miejsca. */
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

/** Obrazki służą tylko do wyświetlenia w Stripe, nie mają wpływu na cenę. Bierzemy co najwyżej jeden adres URL. */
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

/** Klucz miejsca w hali, np. `'<eventId>|A|blue|12'`. */
const getSeatKey = (ticket: RequestedTicket): string => {
	return `${ticket.eventId}|${ticket.sector}|${ticket.block}|${Number(ticket.seating)}`;
};

/** Sprawdza dane biletów z koszyka klienta (bez cen) i odrzuca to samo miejsce wybrane dwa razy. */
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

/** Dolicza do biletów ceny z bazy (z rabatem lub dopłatą zależną od daty wydarzenia). */
export const priceTickets = (tickets: RequestedTicket[], events: Map<string, CheckoutEvent>): CheckoutItem[] => {
	return tickets.map((ticket, index) => {
		const position = `Bilet ${index + 1}`;
		const event = events.get(ticket.eventId);

		return priceTicket(ticket, event, position);
	});
};

/** @param value Wartość rabatu z kodu: ułamek od 0 do 1 (np. 0.2 = -20%). Ceny zaokrąglamy do groszy. */
export const applyDiscount = (items: CheckoutItem[], value: number): CheckoutItem[] => {
	return items.map(item => {
		const discountedPrice = Math.round(item.price * (1 - value) * 100) / 100;
		return { ...item, price: discountedPrice };
	});
};

/** Stripe liczy w groszach i wymaga liczb całkowitych. */
export const toStripeAmount = (price: number): number => Math.round(price * 100);
