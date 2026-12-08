import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPriceMultiplier, applyPriceMultiplier } from '../../../utils/discounts.ts';

const NOW = new Date('2026-01-01T12:00:00Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (days: number): Date => new Date(NOW.getTime() + days * DAY_MS);

describe('getPriceMultiplier', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(NOW);
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it.each([
		[365, 0.75],
		[90, 0.75],
		[89, 0.85],
		[60, 0.85],
		[59, 0.9],
		[30, 0.9],
		[29, 1.1],
		[20, 1.1],
		[19, 1.2],
		[10, 1.2],
		[9, 1.3],
		[5, 1.3],
		[4, 1],
		[0, 1],
		[-10, 1],
	])('returns %s days before the event -> %s', (days, expected) => {
		const result = getPriceMultiplier(inDays(days));

		expect(result).toBe(expected);
	});

	it('counts only full days (89.9 days is still the 60-89 tier)', () => {
		const result = getPriceMultiplier(new Date(inDays(90).getTime() - 1));
		const expected = 0.85;

		expect(result).toBe(expected);
	});

	it('accepts a date string', () => {
		const result = getPriceMultiplier(inDays(100).toISOString() as unknown as Date);
		const expected = 0.75;

		expect(result).toBe(expected);
	});
});

describe('applyPriceMultiplier', () => {
	const prices = { normal: 100, VIP: 250, child: 55 };

	it('applies a discount (multiplier below 1) and rounds up', () => {
		const result = applyPriceMultiplier(0.85, prices);
		const expected = { normal: 85, VIP: 213, child: 47 };

		expect(result).toEqual(expected);
	});

	it('applies a surcharge (multiplier above 1) and rounds up', () => {
		const result = applyPriceMultiplier(1.3, prices);
		const expected = { normal: 130, VIP: 325, child: 72 };

		expect(result).toEqual(expected);
	});

	// 100 * 1.1 = 110.00000000000001 in floating-point arithmetic; without rounding to grosze first, Math.ceil would give 111.
	it.each([
		[50, 55],
		[90, 99],
		[100, 110],
		[110, 121],
		[170, 187],
		[200, 220],
	])('does not overcharge because of float errors: 10%% surcharge on %s PLN -> %s PLN', (price, expected) => {
		const result = applyPriceMultiplier(1.1, { normal: price }).normal;

		expect(result).toBe(expected);
	});

	it('still rounds a real fraction up to whole PLN', () => {
		const result = applyPriceMultiplier(1.1, { normal: 55, VIP: 33.33 });
		const expected = { normal: 61, VIP: 37 };

		expect(result).toEqual(expected);
	});

	it('keeps prices unchanged for a multiplier of exactly 1', () => {
		const result = applyPriceMultiplier(1, prices);
		const expected = prices;

		expect(result).toEqual(expected);
	});

	it('returns an empty object for empty prices', () => {
		const result = applyPriceMultiplier(0.75, {});
		const expected = {};

		expect(result).toEqual(expected);
	});
});
