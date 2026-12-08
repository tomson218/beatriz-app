import type { Types } from 'mongoose';
import OrderModel from './orders.model.ts';
import TicketModel from '../tickets/tickets.model.ts';
import UserModel from '../users/users.model.ts';
import {
	buildOrderTickets,
	buildTickets,
	calcTotalAmount,
	prepareCheckout,
	sendOrderConfirmation,
} from '../payments/payments.service.ts';
import { getOverdueOrderDate } from '../../utils/offlinePayment.ts';
import { ORDER_STATUSES } from '@beatriz/shared/enums/orderStatuses';
import type { OrderStatus, UpdateOrderStatusRequest } from '@beatriz/shared/orders';
import type { CheckoutRequestBody, PdfTicket, PreparedCheckout } from '../payments/payments.type.ts';
import type { UserDocument } from '../users/users.type.ts';
import type { OrderDocument } from './orders.type.ts';
import { AppError } from '../../utils/appError.ts';

const isOrderStatus = (value: unknown): value is OrderStatus => ORDER_STATUSES.includes(value as OrderStatus);

/** Reads the optional `?status=` filter; an unknown status is a 400. */
export const parseOrderStatus = (value: unknown): OrderStatus | undefined => {
	if (value === undefined) {
		return undefined;
	}

	if (!isOrderStatus(value)) {
		throw new AppError(`Invalid order status: ${String(value)}`, 400);
	}

	return value;
};

export const parseOrderDecision = (value: unknown): UpdateOrderStatusRequest['status'] => {
	if (value !== 'paid' && value !== 'rejected') {
		throw new AppError('Order status must be "paid" or "rejected".', 400);
	}

	return value;
};

/** Mongo filter for the admin's order list; no status means every order. */
const getStatusFilter = (status?: OrderStatus) => {
	if (!status) {
		return {};
	}
	// Orders created before offline payments existed have no status, and all of them were paid online.
	if (status === 'paid') {
		return { status: { $in: ['paid', null] } };
	}
	return { status };
};

export const findAllOrders = async (status?: OrderStatus): Promise<OrderDocument[]> => {
	return OrderModel.find(getStatusFilter(status))
		.select('-__v')
		.populate('user', 'username email')
		.populate('tickets.event', 'name date')
		.sort({ date: -1 })
		.exec();
};

export const findOrdersOfUser = async (userId: string): Promise<OrderDocument[]> => {
	return OrderModel.find({ userId }).select('-__v').populate('tickets.event').sort({ date: -1 }).exec();
};

/** Creates an order waiting for payment. Seats are reserved by tickets with the `pending` status. */
export const createPendingOfflineOrder = async (
	user: UserDocument,
	body: CheckoutRequestBody,
): Promise<OrderDocument> => {
	const { items, discountCode }: PreparedCheckout = await prepareCheckout(user, body);

	const order: OrderDocument = await OrderModel.create({
		totalAmount: calcTotalAmount(items),
		date: new Date(),
		userId: user._id,
		currency: 'PLN',
		tickets: buildOrderTickets(items),
		countOfTickets: items.length,
		paymentMethod: 'offline',
		status: 'pending',
		discountCode: discountCode || undefined,
	});

	await TicketModel.insertMany(buildTickets(items, user._id, { orderId: order._id, status: 'pending' }));

	return order;
};

const toPdfTickets = (order: OrderDocument): PdfTicket[] => {
	return order.tickets.map((ticket): PdfTicket => {
		const event = (ticket as unknown as { event?: { name: string; date: Date } }).event;
		const seating = ticket.seating[0];

		return {
			name: event?.name,
			date: event?.date,
			sector: seating?.sector,
			block: seating?.block,
			seating: seating?.seat,
			price: ticket.price,
			type: ticket.type,
		};
	});
};

/** After the payment is approved, marks the discount code as used, clears the cart and emails the tickets. */
const completeOfflinePayment = async (order: OrderDocument): Promise<void> => {
	const user: UserDocument | null = await UserModel.findById(order.userId);

	if (!user) {
		return;
	}

	const appliedDiscount = user.appliedDiscountCodes.find(applied => applied.code === order.discountCode);

	if (appliedDiscount) {
		appliedDiscount.isUsed = true;
	}

	user.cart = [];
	await user.save({ validateBeforeSave: false });

	// The payment is already approved, so an email failure must not undo the admin's decision.
	await sendOrderConfirmation(user.email, order.totalAmount, order.currency, toPdfTickets(order)).catch(
		(error: unknown) => console.error(`Order ${order._id}: confirmation email could not be sent:`, error),
	);
};

/** Marks one order as expired and frees its seats; false when the order is no longer pending. */
const expireOrder = async (orderId: Types.ObjectId): Promise<boolean> => {
	// The status condition prevents expiring an order the admin has just approved.
	const expiredOrder = await OrderModel.findOneAndUpdate({ _id: orderId, status: 'pending' }, { status: 'expired' });

	if (!expiredOrder) {
		return false;
	}

	await TicketModel.deleteMany({ orderId });
	return true;
};

/** Marks offline orders not paid in time as expired and frees their seats. Returns how many expired. */
export const expireOverdueOfflineOrders = async (): Promise<number> => {
	const overdueOrders = await OrderModel.find({
		paymentMethod: 'offline',
		status: 'pending',
		date: { $lte: getOverdueOrderDate() },
	}).select('_id');

	const results: boolean[] = await Promise.all(overdueOrders.map(order => expireOrder(order._id)));
	const expiredCount = results.filter(isExpired => isExpired).length;

	return expiredCount;
};

/** Approves or rejects an offline payment. Rejecting frees the reserved seats. */
export const resolveOfflineOrder = async (
	orderId: string,
	decision: UpdateOrderStatusRequest['status'],
): Promise<OrderDocument> => {
	const order: OrderDocument | null = await OrderModel.findOneAndUpdate(
		{ _id: orderId, paymentMethod: 'offline', status: 'pending', date: { $gt: getOverdueOrderDate() } },
		{ status: decision },
		{ new: true },
	).populate('tickets.event', 'name date');

	if (!order) {
		const orderExists = await OrderModel.exists({ _id: orderId });

		if (orderExists) {
			throw new AppError('This order is not waiting for an offline payment.', 409);
		}
		throw new AppError('No order found with that ID', 404);
	}

	if (decision === 'rejected') {
		await TicketModel.deleteMany({ orderId });

		return order;
	}

	await TicketModel.updateMany({ orderId }, { status: 'active' });
	await completeOfflinePayment(order);

	return order;
};
