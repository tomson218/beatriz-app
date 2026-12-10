import { Schema } from 'mongoose';
import { TICKET_STATUSES } from '#enums/ticketStatuses';
import { TICKET_TYPES } from '#enums/ticketTypes';
import { seatingSchema } from '#schemas/utils';

export const ticketSchemaDef = new Schema({
	eventId: {
		type: Schema.Types.ObjectId,
		ref: 'Event',
		required: [true, 'Podaj wydarzenie.'],
	},
	seating: {
		type: seatingSchema,
		required: [true, 'Podaj miejsce.'],
	},
	userId: {
		type: Schema.Types.ObjectId,
		ref: 'User',
		required: [true, 'Podaj użytkownika.'],
	},
	quantity: {
		type: Number,
		required: [true, 'Podaj liczbę biletów.'],
		min: 1,
		max: 999,
	},
	price: {
		type: Number,
		required: [true, 'Podaj cenę.'],
		min: 1,
	},
	type: {
		type: String,
		required: [true, 'Podaj typ biletu.'],
		enum: TICKET_TYPES,
	},
	date: {
		type: Date,
		required: [true, 'Podaj datę wydarzenia.'],
	},
	orderId: {
		type: Schema.Types.ObjectId,
		ref: 'Order',
	},
	status: {
		type: String,
		enum: TICKET_STATUSES,
		default: 'active',
	},
});

ticketSchemaDef.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });
ticketSchemaDef.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
