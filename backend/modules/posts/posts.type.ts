import type { HydratedDocumentFromSchema } from 'mongoose';
import type { forumSchema } from '@beatriz/shared/schemas/forumSchema';
import type { EventDto } from '@beatriz/shared/events';

export type PostDocument = HydratedDocumentFromSchema<typeof forumSchema>;

export interface PostsByEventParams {
	eventId: EventDto['_id'];
}
