export const formattedDate = (date: Date) => date.toLocaleDateString('pl-PL');

export const formattedTime = (time: Date) => time.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });

/** Polish date and time, e.g. "24.12.2026 20:00". */
export const formattedDateTime = (date: Date | string) =>
	`${formattedDate(new Date(date))} ${formattedTime(new Date(date))}`;
