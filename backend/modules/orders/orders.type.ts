import type { HydratedDocumentFromSchema } from 'mongoose';
import type { orderSchema } from '@beatriz/shared/schemas/orderSchema';
import type { OrderDto } from '@beatriz/shared/orders';

export type OrderDocument = HydratedDocumentFromSchema<typeof orderSchema>;

/** Route params are always strings, so the id comes from the DTO (not the ObjectId of the document). */
export interface OrderRouteParams {
	id: OrderDto['_id'];
}
