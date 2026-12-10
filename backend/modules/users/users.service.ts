import mongoose from 'mongoose';
import UserModel from './users.model.ts';
import type { Event } from '@beatriz/shared/events';
import type { Cart, UpdateMeRequest, UpdateUserRequest } from '@beatriz/shared/users';
import type { UserDocument } from './users.type.ts';
import { AppError } from '../../utils/appError.ts';

const USER_NOT_FOUND = 'Nie znaleziono użytkownika o podanym ID.';

const requireUser = (user: UserDocument | null): UserDocument => {
	if (!user) {
		throw new AppError(USER_NOT_FOUND, 404);
	}
	return user;
};

export const findAllUsers = async (): Promise<UserDocument[]> => {
	return UserModel.find();
};

export const findUserById = async (id: string): Promise<UserDocument> => {
	return requireUser(await UserModel.findById(id));
};

export const updateOwnProfile = async (userId: string, changes: UpdateMeRequest): Promise<UserDocument> => {
	const { username, email, firstName, lastName } = changes;
	const user: UserDocument | null = await UserModel.findByIdAndUpdate(
		userId,
		{ username, email, firstName, lastName },
		{ new: true, runValidators: true },
	);

	return requireUser(user);
};

export const updateUserByAdmin = async (id: string, changes: UpdateUserRequest): Promise<UserDocument> => {
	const { username, email, firstName, lastName, role } = changes;
	const user: UserDocument | null = await UserModel.findByIdAndUpdate(
		id,
		{ username, email, firstName, lastName, role },
		{ new: true, runValidators: true },
	);

	return requireUser(user);
};

export const findFavouriteEvents = async (userId: string): Promise<Event[]> => {
	const user = await UserModel.findById(userId).populate<{ favouriteEvents: Event[] }>('favouriteEvents').exec();

	if (!user) {
		throw new AppError(USER_NOT_FOUND, 404);
	}
	return user.favouriteEvents;
};

export const addFavouriteEvent = async (userId: string, eventId: string): Promise<void> => {
	const user = requireUser(await UserModel.findById(userId));

	const isAlreadyFavourite: boolean = user.favouriteEventIds.some(favouriteId => favouriteId.toString() === eventId);

	if (isAlreadyFavourite) {
		throw new AppError('To wydarzenie jest już na liście ulubionych.', 409);
	}

	user.favouriteEventIds.push(new mongoose.Types.ObjectId(eventId));
	await user.save({ validateBeforeSave: false });
};

export const removeFavouriteEvent = async (userId: string, eventId: string): Promise<void> => {
	const user = requireUser(await UserModel.findById(userId));

	const favouriteIndex: number = user.favouriteEventIds.findIndex(favouriteId => favouriteId.toString() === eventId);

	if (favouriteIndex === -1) {
		throw new AppError('Tego wydarzenia nie ma na liście ulubionych.', 404);
	}

	user.favouriteEventIds.splice(favouriteIndex, 1);
	await user.save({ validateBeforeSave: false });
};

export const saveCart = async (userId: string, cart: Cart): Promise<void> => {
	await UserModel.findByIdAndUpdate(userId, { cart }, { new: true, runValidators: true });
};
