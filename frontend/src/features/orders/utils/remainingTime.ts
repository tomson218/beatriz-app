export const SECOND = 1000;
const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Formats a duration as `HH:MM:SS`, with a `N d` prefix when it is at least one day. */
export const formatRemainingTime = (ms: number): string => {
	const days = Math.floor(ms / DAY);
	const hours = Math.floor((ms % DAY) / HOUR);
	const minutes = Math.floor((ms % HOUR) / MINUTE);
	const seconds = Math.floor((ms % MINUTE) / SECOND);

	const pad = (value: number) => String(value).padStart(2, '0');
	const time = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

	return days > 0 ? `${days} d ${time}` : time;
};
