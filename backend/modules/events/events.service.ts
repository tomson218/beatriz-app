import EventModel from './events.model.ts';
import { getPriceMultiplier, applyPriceMultiplier } from '../../utils/discounts.ts';
import { validatePositiveNumber } from '../../utils/validateNumbers.ts';
import type { Event } from '@beatriz/shared/events';
import type { CreateEventInput, EventWithCurrentPrices } from './events.type.ts';
import { AppError } from '../../utils/appError.ts';

/** Zamienia listę rozdzieloną przecinkami na tablicę bez zbędnych spacji. */
const parseCommaSeparatedList = (value: string): string[] => value.split(',').map(item => item.trim());

const requireEvent = <T>(event: T | null): T => {
	if (!event) {
		throw new AppError('No event found with that ID', 404);
	}

	return event;
};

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

	return withCurrentPrices(requireEvent(event));
};

export const createEvent = async (input: CreateEventInput, imageFilename?: string): Promise<Event> => {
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
	return requireEvent(await EventModel.findByIdAndUpdate(id, { description }, { new: true }));
};

export const deleteEventById = async (id: string): Promise<void> => {
	requireEvent(await EventModel.findByIdAndDelete(id));
};
