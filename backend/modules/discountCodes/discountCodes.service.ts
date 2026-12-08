import DiscountCodeModel from './discountCodes.model.ts';
import UserModel from '../users/users.model.ts';
import { validateNonNegativeNumber } from '../../utils/validateNumbers.ts';
import type { DiscountCodeRequest } from '@beatriz/shared/discountCodes';
import type { UserDocument } from '../users/users.type.ts';
import type { DiscountCodeDocument } from './discountCodes.type.ts';
import { AppError } from '../../utils/appError.ts';

const isDiscountCodeExpired = (discountCode: DiscountCodeDocument): boolean => {
	const expirationTime = new Date(discountCode.expiration).getTime();
	return Date.now() > expirationTime;
};

const meetsUsageConditions = (discountCode: DiscountCodeDocument, orderTotal: number): boolean => {
	return orderTotal >= discountCode.usageConditions;
};

const isDiscountCodeUsedByUser = (user: UserDocument, code: string): boolean => {
	return user.appliedDiscountCodes.some(applied => applied.code === code && applied.isUsed === true);
};

export const findAllDiscountCodes = async (): Promise<DiscountCodeDocument[]> => {
	return DiscountCodeModel.find().select('-__v');
};

export const createDiscountCode = async (input: DiscountCodeRequest): Promise<DiscountCodeDocument> => {
	validateNonNegativeNumber(input.value, 'Wartość rabatu');
	validateNonNegativeNumber(input.usageLimit, 'Limit użycia');
	validateNonNegativeNumber(input.usageConditions, 'Warunki użycia');

	return DiscountCodeModel.create({
		code: input.code,
		value: input.value,
		expiration: input.expiration,
		usageLimit: input.usageLimit,
		usageConditions: input.usageConditions,
	});
};

export const getUsableDiscountCode = async (
	code: string,
	orderTotal: number,
	user: UserDocument,
): Promise<DiscountCodeDocument> => {
	const discountCode: DiscountCodeDocument | null = await DiscountCodeModel.findOne({ code });

	if (!discountCode) {
		throw new AppError('Nie znaleziono kodu rabatowego.', 404);
	}

	if (isDiscountCodeExpired(discountCode)) {
		throw new AppError('Kod rabatowy wygasł.', 400);
	}

	if (!meetsUsageConditions(discountCode, orderTotal)) {
		throw new AppError('Wartość zamówienia nie spełnia warunków użycia kodu.', 400);
	}

	if (isDiscountCodeUsedByUser(user, code)) {
		throw new AppError('Kod rabatowy został już użyty.', 409);
	}

	return discountCode;
};

export const applyDiscountCodeForUser = async (
	userId: string,
	enteredCode: string,
	orderTotal: number,
): Promise<number> => {
	validateNonNegativeNumber(orderTotal, 'Kwota zamówienia');

	const user: UserDocument | null = await UserModel.findById(userId);

	if (!user) {
		throw new AppError('Nie znaleziono użytkownika.', 404);
	}

	const discountCode: DiscountCodeDocument = await getUsableDiscountCode(enteredCode, orderTotal, user);

	user.appliedDiscountCodes.push({ isUsed: false, code: discountCode.code });
	await user.save();

	return discountCode.value;
};
