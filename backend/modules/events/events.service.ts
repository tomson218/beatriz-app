import EventModel from './events.model.ts';
import { getPriceMultiplier, applyPriceMultiplier } from '../../utils/discounts.ts';
import { validatePositiveNumber } from '../../utils/validateNumbers.ts';
import type { Event } from '@beatriz/shared/events';
import type { CreateEventInput, EventWithCurrentPrices } from './events.type.ts';
import { AppError } from '../../utils/appError.ts';

/** Zamienia listę rozdzieloną przecinkami na tablicę bez zbędnych spacji. */
const parseCommaSeparatedList = (value: string): string[] => value.split(',').map(item => item.trim());

const EVENT_NOT_FOUND = 'No event found with that ID';

/** Przelicza ceny wydarzenia z rabatem lub dopłatą zależną od liczby dni do wydarzenia. */
const withCurrentPrices = (event: Event): EventWithCurrentPrices => {
	const priceMultiplier = getPriceMultiplier(event.date);
	const prices = applyPriceMultiplier(priceMultiplier, event.prices as Record<string, number>) as Event['prices'];

	return { ...event, priceMultiplier, prices };
};

export const findUpcomingEvents = async (): Promise<EventWithCurrentPrices[]> => {
	const events: Event[] = await EventModel.find({ date: { $gte: new Date() } })
		.sort({ date: 1 })
		.lean();

	return events.map(withCurrentPrices);
};

export const findEventById = async (id: string): Promise<EventWithCurrentPrices> => {
	const event: Event | null = await EventModel.findById(id).select('-__v').lean();

	if (!event) {
		throw new AppError(EVENT_NOT_FOUND, 404);
	}
	return withCurrentPrices(event);
};

/** Saves a new event from the admin form (prices and lists arrive as text). */
export const createEventFromForm = async (input: CreateEventInput, imageFilename?: string): Promise<Event> => {
	const childPrice: number = Number(input.child);
	const normalPrice: number = Number(input.normal);
	const vipPrice: number = Number(input.vip);

	validatePositiveNumber(childPrice, 'Cena biletu dziecięcego');
	validatePositiveNumber(normalPrice, 'Cena biletu normalnego');
	validatePositiveNumber(vipPrice, 'Cena biletu VIP');

	return EventModel.create({
		name: input.name,
		date: input.date,
		description: input.description,
		type: input.type,
		seatRequired: input.seatRequired,
		image: imageFilename,
		prices: { child: childPrice, normal: normalPrice, VIP: vipPrice },
		sectors: parseCommaSeparatedList(input.sectors),
		star: parseCommaSeparatedList(input.star),
	});
};

export const updateEventDescription = async (id: string, description: string): Promise<Event> => {
	const event = await EventModel.findByIdAndUpdate(id, { description }, { new: true });

	if (!event) {
		throw new AppError(EVENT_NOT_FOUND, 404);
	}
	return event;
};

export const deleteEventById = async (id: string): Promise<void> => {
	const deletedEvent = await EventModel.findByIdAndDelete(id);

	if (!deletedEvent) {
		throw new AppError(EVENT_NOT_FOUND, 404);
	}
};
