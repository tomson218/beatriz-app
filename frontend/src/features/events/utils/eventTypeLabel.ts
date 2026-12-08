import { EVENT_TYPE_OPTIONS } from '@beatriz/shared/constants/eventTypes';

/** Polish label of an event type, e.g. `'concert'` → `'Koncert'`; an unknown type is returned as is. */
export const getEventTypeLabel = (type: string): string => {
	const option = EVENT_TYPE_OPTIONS.find(eventTypeOption => eventTypeOption.value === type);

	if (option) {
		return option.label;
	}
	return type;
};
