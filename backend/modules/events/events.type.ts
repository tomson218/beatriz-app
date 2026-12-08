import type { Event, EventDto } from '@beatriz/shared/events';

export interface EventRouteParams {
	id: EventDto['_id'];
}

export type EventWithCurrentPrices = Event & { priceMultiplier?: number };

export type CreateEventInput = Pick<Event, 'name' | 'description' | 'type' | 'seatRequired'> & {
	date: string;
	star: string;
	sectors: string;
	child: string;
	normal: string;
	vip: string;
};
