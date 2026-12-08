import type { EventDto, EventFilter } from '@beatriz/shared/events';
import { parseEventDate } from './eventDate';

type Matcher = (event: EventDto, filter: EventFilter) => boolean;

/** Day key (`YYYY-MM-DD`), so dates compare by day regardless of the time. */
const toDayKey = (date: string | Date): string => parseEventDate(date).toISOString().split('T')[0];

const includesIgnoringCase = (text: string, query: string): boolean => text.toLowerCase().includes(query.toLowerCase());

/** Every criterion; an empty criterion (no date, no text, nothing ticked) lets every event through. */
const MATCHERS: Matcher[] = [
	(event, { date }) => !date || toDayKey(event.date) === toDayKey(date),
	(event, { name }) => !name || includesIgnoringCase(event.name, name),
	(event, { type }) => type.length === 0 || type.includes(event.type),
	(event, { star }) => !star.trim() || event.star.some(eventStar => includesIgnoringCase(eventStar, star.trim())),
	(event, { seatRequired }) => seatRequired.length === 0 || seatRequired.includes(event.seatRequired),
	(event, { minPrice, maxPrice }) => {
		const normalPrice = event.prices?.normal ?? 0;
		return normalPrice >= minPrice && normalPrice <= maxPrice;
	},
];

/** True when the event meets all active criteria of the filter. */
export const matchesEventFilter: Matcher = (event, filter) => MATCHERS.every(matches => matches(event, filter));
