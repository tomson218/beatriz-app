import type { NextFunction, Request, Response } from 'express';
import UserModel from '../../modules/users/users.model.ts';
import { getBearerToken, verifyAccessToken } from '../../utils/authTokens.ts';
import type { UserRole } from '@beatriz/shared/users';
import type { UserDocument } from '../../modules/users/users.type.ts';
import { AppError } from '../../utils/appError.ts';

const createForbiddenError = (): Error => new AppError('Nie masz uprawnień do wykonania tej operacji.', 403);

export const protect = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
	const accessToken: string | undefined = getBearerToken(req);

	if (!accessToken) {
		res.status(401).json({ status: 'fail', message: 'Dostęp wymaga zalogowania. Zaloguj się.' });
		return;
	}

	let userId: string;

	try {
		userId = verifyAccessToken(accessToken).id;
	} catch {
		res.status(401).json({ status: 'fail', message: 'Token jest nieprawidłowy lub wygasł. Zaloguj się ponownie.' });
		return;
	}

	try {
		const user: UserDocument | null = await UserModel.findById(userId);

		if (!user) {
			res.status(401).json({ status: 'fail', message: 'Nie znaleziono użytkownika powiązanego z tym tokenem.' });
			return;
		}

		req.user = user;
		next();
	} catch (error) {
		next(error);
	}
};

export const restrictTo = (...roles: UserRole[]) => {
	return (req: Request, res: Response, next: NextFunction): void => {
		next(roles.includes(req.user.role) ? undefined : createForbiddenError());
	};
};

export const restrictToSelfOr = (...roles: UserRole[]) => {
	return (req: Request, res: Response, next: NextFunction): void => {
		const isOwner: boolean = String(req.user._id) === req.params.id;

		next(isOwner || roles.includes(req.user.role) ? undefined : createForbiddenError());
	};
};
