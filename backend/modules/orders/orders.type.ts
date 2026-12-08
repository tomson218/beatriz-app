import type { HydratedDocumentFromSchema } from 'mongoose';
import type { orderSchema } from '@beatriz/shared/schemas/orderSchema';
import type { OrderDto } from '@beatriz/shared/orders';

export type OrderDocument = HydratedDocumentFromSchema<typeof orderSchema>;

export interface OrderRouteParams {
	id: OrderDto['_id'];
}
