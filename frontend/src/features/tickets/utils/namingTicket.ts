import type { BlockType } from '@beatriz/shared/tickets';
import type { CssModuleClasses } from '@/shared/types/css';

const BLOCK_NAMES: Record<BlockType, string> = {
	blue: 'niebieska',
	green: 'zielona',
	yellow: 'żółta',
	black: 'czarna',
};

const TICKET_TYPE_NAMES: Record<string, string> = {
	VIP: 'VIP',
	normal: 'Normalny',
	child: 'Dziecięcy',
};

/** Polish zone colour (lower case); a missing zone counts as black. */
export const getNameBlock = (block?: BlockType | null): string => BLOCK_NAMES[block ?? 'black'] ?? BLOCK_NAMES.black;

/** Polish ticket type name. */
export const getNameTypeTicket = (type: string): string => TICKET_TYPE_NAMES[type] ?? 'Nieznany';

/** Classes of the zone badge: the base class plus its colour modifier. */
export const getBlockBadgeClass = (block: BlockType | null | undefined, classes: CssModuleClasses): string =>
	`${classes['block-badge']} ${classes[`block-badge--${block}`]}`;
