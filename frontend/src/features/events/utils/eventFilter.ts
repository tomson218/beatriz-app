import type { EventDto, EventFilter } from '@beatriz/shared/events';
import { parseEventDate } from './eventDate';

// Each check lets every event through when its part of the filter is empty.

/** Day key (`YYYY-MM-DD`), so dates compare by day regardless of the time. */
const toDayKey = (date: string | Date): string => {
	return parseEventDate(date).toISOString().split('T')[0];
};

const includesIgnoringCase = (text: string, query: string): boolean => {
	return text.toLowerCase().includes(query.toLowerCase());
};

const matchesDate = (event: EventDto, date: string): boolean => {
	if (!date) return true;
	return toDayKey(event.date) === toDayKey(date);
};

const matchesName = (event: EventDto, name: string): boolean => {
	if (!name) return true;
	return includesIgnoringCase(event.name, name);
};

const matchesType = (event: EventDto, types: EventFilter['type']): boolean => {
	if (types.length === 0) return true;
	return types.includes(event.type);
};

const matchesStar = (event: EventDto, star: string): boolean => {
	const query = star.trim();
	if (!query) return true;
	return event.star.some(eventStar => includesIgnoringCase(eventStar, query));
};

const matchesSeatRequired = (event: EventDto, seatRequired: EventFilter['seatRequired']): boolean => {
	if (seatRequired.length === 0) return true;
	return seatRequired.includes(event.seatRequired);
};

const matchesPrice = (event: EventDto, minPrice: number, maxPrice: number): boolean => {
	const normalPrice = event.prices?.normal ?? 0;
	return normalPrice >= minPrice && normalPrice <= maxPrice;
};

/** True when the event meets every part of the filter. */
export const matchesEventFilter = (event: EventDto, filter: EventFilter): boolean => {
	return (
		matchesDate(event, filter.date) &&
		matchesName(event, filter.name) &&
		matchesType(event, filter.type) &&
		matchesStar(event, filter.star) &&
		matchesSeatRequired(event, filter.seatRequired) &&
		matchesPrice(event, filter.minPrice, filter.maxPrice)
	);
};

const compareByDate = (a: EventDto, b: EventDto): number => {
	return parseEventDate(a.date).getTime() - parseEventDate(b.date).getTime();
};

/** Events that match the filter, soonest first. */
export const getFilteredEvents = (events: EventDto[], filter: EventFilter): EventDto[] => {
	const matchingEvents = events.filter(event => matchesEventFilter(event, filter));
	return matchingEvents.sort(compareByDate);
};
