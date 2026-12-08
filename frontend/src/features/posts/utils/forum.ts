import { getUserId } from '@/features/auth/utils/session';

/** True when the message has no text besides whitespace. */
export const isEmptyMessage = (message: string): boolean => message.trim() === '';

/** True when the post was written by the logged-in user. */
export const isPostAuthor = (postUserId: string): boolean => {
	const userId = getUserId();

	return userId !== null && postUserId === userId;
};
