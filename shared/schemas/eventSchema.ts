import { Schema } from 'mongoose';
import { sectorSchema, pricesSchema } from '#schemas/utils';
import { EVENT_TYPES } from '#enums/eventTypes';

export const eventSchema = new Schema(
	{
		name: {
			type: String,
			required: [true, 'Podaj nazwę wydarzenia.'],
		},
		date: {
			type: Date,
			required: [true, 'Podaj datę wydarzenia.'],
		},
		star: {
			type: [String],
			required: [true, 'Podaj gwiazdy wydarzenia.'],
		},
		description: {
			type: String,
			required: [true, 'Podaj opis wydarzenia.'],
		},
		seatRequired: {
			type: Boolean,
			required: [true, 'Określ, czy wydarzenie wymaga miejsc siedzących.'],
		},
		sectors: {
			type: [sectorSchema],
			required: [true, 'Podaj sektory wydarzenia.'],
		},
		image: {
			type: String,
			default: 'default.jpg',
		},
		prices: pricesSchema,
		type: {
			type: String,
			required: [true, 'Podaj typ wydarzenia.'],
			default: 'concert',
			enum: EVENT_TYPES,
		},
	},
	{
		timestamps: true,
	},
);
