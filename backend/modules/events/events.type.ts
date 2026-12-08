import type { Event, EventDto, EventType } from '@beatriz/shared/events';

/** Route params are always strings, so the id comes from the DTO (not the ObjectId of the document). */
export interface EventRouteParams {
	id: EventDto['_id'];
}

/** Wydarzenie z cenami na dziś (po rabacie lub dopłacie zależnej od daty). */
export type EventWithCurrentPrices = Event & { priceMultiplier?: number };

/** Dane z formularza tworzenia wydarzenia (multipart): liczby i listy przychodzą jako napisy. */
export interface CreateEventInput {
	name: string;
	date: string;
	description: string;
	type: EventType;
	seatRequired: boolean;
	star: string;
	sectors: string;
	child: string;
	normal: string;
	vip: string;
}
