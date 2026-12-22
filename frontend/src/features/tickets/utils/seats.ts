/**
 * Parses the `seats` URL parameter into an array of seat numbers.
 * Returns an empty array when `seats` is empty, null or '0'.
 */
export function parseInitialSelectedSeats(seats: string | undefined): number[] {
	const hasNoSeatsParam = !seats;
	const isEmptySeatsPlaceholder = seats === '0';

	if (hasNoSeatsParam || isEmptySeatsPlaceholder) return [];
	return seats.split(',').map(seat => Number(seat));
}

/**
 * Checks whether a seat is taken (is in occupiedSeats).
 */
export function isSeatOccupied(seat: number, occupiedSeats: number[]): boolean {
	return occupiedSeats.includes(seat);
}

/**
 * Checks whether a seat is selected (is in selectedSeats).
 */
export function isSeatSelected(seat: number, selectedSeats: number[]): boolean {
	return selectedSeats.includes(seat);
}

/**
 * Splits the seats from the URL into the ones that can be booked and the ones that cannot
 * (already taken, or not on the plan). Duplicates are dropped.
 */
export function splitRequestedSeats(
	requestedSeats: number[],
	occupiedSeats: number[],
	seatNumbers: number[],
): { selectedSeats: number[]; unavailableSeats: number[] } {
	const uniqueSeats = [...new Set(requestedSeats)];
	const isAvailable = (seat: number) => seatNumbers.includes(seat) && !isSeatOccupied(seat, occupiedSeats);

	return {
		selectedSeats: uniqueSeats.filter(isAvailable),
		unavailableSeats: uniqueSeats.filter(seat => !isAvailable(seat)),
	};
}

/**
 * Checks whether no seats are selected (selectedSeats is empty).
 */
export function hasNoSelectedSeats(selectedSeats: number[]): boolean {
	return selectedSeats.length === 0;
}

/**
 * Builds a URL with the seat parameters (eventId, sector, block, seats).
 */
export function buildSeatsUrl(
	pathname: string,
	eventId: string,
	sector: string,
	block: string,
	seats: number[],
): string {
	return `${pathname}?eventId=${eventId}&sector=${sector}&block=${block}&seats=${seats.join(',')}`;
}

/**
 * Marker for an order without numbered seats (used instead of a seat number).
 */
export const NO_SEAT = 'no-seat';

/**
 * Checks whether the "no seat" marker (NO_SEAT) was passed instead of a seat number.
 */
export function isNoSeatPlaceholder(seat: string): boolean {
	return seat === NO_SEAT;
}
