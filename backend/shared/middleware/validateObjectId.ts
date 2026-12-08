import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/appError.ts';

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

/** Odrzuca identyfikator w złym formacie statusem 400. Podpinać przez `router.param`. */
export const validateObjectId = (
	req: Request,
	res: Response,
	next: NextFunction,
	value: string,
	name: string,
): void => {
	if (OBJECT_ID_REGEX.test(value)) {
		next();
		return;
	}

	next(new AppError(`Invalid ${name}: ${value}`, 400));
};
