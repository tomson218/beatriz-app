import { Schema } from 'mongoose';

export const forumSchema = new Schema({
	date: {
		type: Date,
		required: [true, 'Podaj datę wpisu na forum.'],
	},
	userId: {
		type: Schema.Types.ObjectId,
		ref: 'User',
		required: [true, 'Podaj autora wpisu na forum.'],
	},
	eventId: {
		type: Schema.Types.ObjectId,
		ref: 'Event',
		required: [true, 'Podaj wydarzenie, którego dotyczy wpis.'],
	},
	message: {
		type: String,
		required: [true, 'Podaj treść wiadomości.'],
		trim: true,
		maxlength: [1000, 'Wiadomość może mieć najwyżej 1000 znaków.'],
	},
});

forumSchema.virtual('user', { ref: 'User', localField: 'userId', foreignField: '_id', justOne: true });
forumSchema.virtual('event', { ref: 'Event', localField: 'eventId', foreignField: '_id', justOne: true });
