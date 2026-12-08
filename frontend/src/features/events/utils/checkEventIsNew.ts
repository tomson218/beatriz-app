import { NEW_EVENT } from '@beatriz/shared/constants/misc';

const DAY_MS = 24 * 60 * 60 * 1000;

/** True for events dated at most NEW_EVENT days ago (and for all upcoming ones). */
export const checkEventIsNew = (date: Date): boolean => (Date.now() - date.getTime()) / DAY_MS <= NEW_EVENT;
