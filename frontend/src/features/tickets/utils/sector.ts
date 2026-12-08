/** True when the event sells tickets for this sector. */
export const isSectorAvailable = (sector: string, availableSectors: string[]): boolean =>
	availableSectors.includes(sector);

/** URL of the zone choice for the sector, or '' when no sector is selected yet. */
export const buildBlocksUrl = (eventId: string, sector: string): string =>
	sector ? `/blocks?eventId=${eventId}&sector=${sector}` : '';
