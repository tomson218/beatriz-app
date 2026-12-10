import { Schema } from 'mongoose';
import validator from 'validator';

export const discountCodeSchema = new Schema({
	code: {
		type: String,
		required: [true, 'Podaj kod rabatowy.'],
		unique: true,
		validate: [validator.isAlphanumeric, 'Kod rabatowy może zawierać tylko litery i cyfry.'],
	},
	value: {
		type: Number,
		required: [true, 'Podaj wartość rabatu.'],
		min: 0,
		max: 1,
	},
	expiration: {
		type: Date,
		required: [true, 'Podaj datę ważności kodu rabatowego.'],
	},
	usageLimit: {
		type: Number,
		required: [true, 'Podaj limit użycia kodu rabatowego.'],
		min: 0,
		max: 1000,
	},
	usageConditions: {
		type: Number,
		required: [true, 'Podaj warunki użycia kodu rabatowego.'],
	},
});
