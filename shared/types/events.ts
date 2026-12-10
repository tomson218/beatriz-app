import type { ItemResponse, ListResponse } from '#types/common';
import type { Types, InferSchemaType } from 'mongoose';
import type { eventSchema } from '#schemas/eventSchema';
import type { EVENT_TYPES } from '#enums/eventTypes';

export type Event = InferSchemaType<typeof eventSchema> & { _id: Types.ObjectId };
export type EventType = (typeof EVENT_TYPES)[number];

export interface EventDto extends Omit<Event, '_id' | 'createdAt' | 'updatedAt'> {
	_id: string;
	/** Price multiplier that depends on the number of days until the event, e.g. 0.75 (-25%) or 1.1 (+10%). */
	priceMultiplier?: number;
}

export interface EventIdParams {
	eventId: EventDto['_id'];
}

export interface EventFilter {
	date: string;
	name: Event['name'];
	star: Event['star'][number];
	minPrice: number;
	maxPrice: number;
	type: EventType[];
	seatRequired: Event['seatRequired'][];
}

export type GetAllEventsResponse = ListResponse<'events', EventDto>;

export type EventResponse = ItemResponse<'event', EventDto>;

export type EventRequest = Pick<
	Event,
	'name' | 'star' | 'description' | 'seatRequired' | 'sectors' | 'prices' | 'type'
> & {
	date: string;
	image?: string;
};

export type CreateEventRequest = EventRequest;

export type UpdateEventRequest = Partial<
	Pick<Event, 'name' | 'date' | 'star' | 'description' | 'seatRequired' | 'sectors' | 'image' | 'prices' | 'type'>
>;

export interface DeleteEventResponse {
	message: string;
}
