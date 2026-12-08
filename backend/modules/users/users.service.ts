import mongoose from 'mongoose';
import UserModel from './users.model.ts';
import type { Event } from '@beatriz/shared/events';
import type { Cart, UpdateMeRequest, UpdateUserRequest } from '@beatriz/shared/users';
import type { UserDocument } from './users.type.ts';
import { AppError } from '../../utils/appError.ts';

const USER_NOT_FOUND = 'No user found with that ID';

/** Throws 404 when the user does not exist. */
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

/** Aktualizuje profil zalogowanego użytkownika: tylko jawnie wymienione pola (bez hasła i roli). */
export const updateOwnProfile = async (userId: string, changes: UpdateMeRequest): Promise<UserDocument> => {
	const { username, email, firstName, lastName } = changes;
	const user: UserDocument | null = await UserModel.findByIdAndUpdate(
		userId,
		{ username, email, firstName, lastName },
		{ new: true, runValidators: true },
	);

	return requireUser(user);
};

/** Edycja użytkownika przez administratora: tylko jawnie wymienione pola (bez haseł i danych technicznych). */
export const updateUserByAdmin = async (id: string, changes: UpdateUserRequest): Promise<UserDocument> => {
	const { username, email, firstName, lastName, role } = changes;
	const user: UserDocument | null = await UserModel.findByIdAndUpdate(
		id,
		{ username, email, firstName, lastName, role },
		{ new: true, runValidators: true },
	);

	return requireUser(user);
};

export const deactivateAccount = async (userId: string): Promise<void> => {
	await UserModel.findByIdAndUpdate(userId, { active: false });
};

export const deleteUserById = async (id: string): Promise<void> => {
	requireUser(await UserModel.findByIdAndDelete(id));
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
		throw new AppError('This event is on your list of favourites.', 409);
	}

	user.favouriteEventIds.push(new mongoose.Types.ObjectId(eventId));
	await user.save({ validateBeforeSave: false });
};

export const removeFavouriteEvent = async (userId: string, eventId: string): Promise<void> => {
	const user = requireUser(await UserModel.findById(userId));

	const favouriteIndex: number = user.favouriteEventIds.findIndex(favouriteId => favouriteId.toString() === eventId);

	if (favouriteIndex === -1) {
		throw new AppError('This event is not on your list of favourites.', 404);
	}

	user.favouriteEventIds.splice(favouriteIndex, 1);
	await user.save({ validateBeforeSave: false });
};

/** Zapisuje koszyk wysłany przez klienta. Uwaga: to NIE jest koszyk zatwierdzony do płatności (patrz moduł `payments`). */
export const saveCart = async (userId: string, cart: Cart): Promise<void> => {
	await UserModel.findByIdAndUpdate(userId, { cart }, { new: true, runValidators: true });
};
