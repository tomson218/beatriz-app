import { Schema } from 'mongoose';
import { ticketSchema } from '#schemas/utils';
import { CURRENCIES } from '#enums/currencies';
import { ORDER_STATUSES } from '#enums/orderStatuses';
import { PAYMENT_METHODS } from '#enums/paymentMethods';

export const orderSchema = new Schema({
	totalAmount: {
		type: Number,
		required: [true, 'Podaj kwotę zamówienia.'],
	},
	date: {
		type: Date,
		required: [true, 'Podaj datę zamówienia.'],
	},
	userId: {
		type: Schema.Types.ObjectId,
		ref: 'User',
		required: [true, 'Podaj użytkownika zamówienia.'],
	},
	currency: {
		type: String,
		required: [true, 'Podaj walutę zamówienia.'],
		enum: CURRENCIES,
	},
	tickets: [ticketSchema],
	eventId: {
		type: Schema.Types.ObjectId,
		ref: 'Event',
	},
	countOfTickets: {
		type: Number,
		required: [true, 'Podaj liczbę biletów.'],
		min: 1,
		max: 999,
	},
	paymentMethod: {
		type: String,
		enum: PAYMENT_METHODS,
		default: 'online',
	},
	status: {
		type: String,
		enum: ORDER_STATUSES,
		default: 'paid',
	},
	discountCode: String,
});

orderSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });
orderSchema.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
