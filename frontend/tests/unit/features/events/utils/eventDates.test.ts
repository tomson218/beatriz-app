import { checkEventIsNew } from '@/features/events/utils/checkEventIsNew';
import { parseEventDate } from '@/features/events/utils/eventDate';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const ago = (ms: number): Date => new Date(NOW.getTime() - ms);

beforeEach(() => {
	vi.useFakeTimers({ toFake: ['Date'] });
	vi.setSystemTime(NOW);
});

afterEach(() => {
	vi.useRealTimers();
});

describe('checkEventIsNew', () => {
	it.each([
		['today', ago(0), true],
		['exactly 7 days ago', ago(7 * DAY_MS), true],
		['8 days ago', ago(8 * DAY_MS), false],
	])('an event added %s is new: %s', (_label, date, expected) => {
		const result = checkEventIsNew(date);

		expect(result).toBe(expected);
	});
});

describe('parseEventDate', () => {
	it('parses a date string and keeps Date objects as dates', () => {
		const result = [parseEventDate('2026-07-15T20:00:00.000Z'), parseEventDate(NOW)];
		const expected = [new Date('2026-07-15T20:00:00.000Z'), NOW];

		expect(result).toEqual(expected);
	});
});
