const DAY_MS = 1000 * 60 * 60 * 24;

/**
 * Price multiplier for buying a ticket now, based on full days left until the event:
 * early tickets are cheaper (0.75 = 25% off), late ones dearer (1.3 = 30% more); 1 means the base price.
 */
export const getPriceMultiplier = (eventDate: Date): number => {
	const daysUntilEvent = Math.floor((new Date(eventDate).getTime() - Date.now()) / DAY_MS);

	if (daysUntilEvent >= 90) return 0.75;
	if (daysUntilEvent >= 60) return 0.85;
	if (daysUntilEvent >= 30) return 0.9;
	if (daysUntilEvent >= 20) return 1.1;
	if (daysUntilEvent >= 10) return 1.2;
	if (daysUntilEvent >= 5) return 1.3;

	return 1;
};

/** Rounds to grosze first (removes float errors like 110.00000000000001), then up to whole PLN. */
const ceilToWholePln = (amount: number): number => Math.ceil(Math.round(amount * 100) / 100);

/** Multiplies every price, e.g. `{ normal: 100 }` with 0.85 gives `{ normal: 85 }`. */
export const applyPriceMultiplier = (multiplier: number, prices: Record<string, number>): Record<string, number> => {
	const newPrices: Record<string, number> = {};

	Object.keys(prices).forEach(ticketType => {
		newPrices[ticketType] = ceilToWholePln(prices[ticketType] * multiplier);
	});

	return newPrices;
};
