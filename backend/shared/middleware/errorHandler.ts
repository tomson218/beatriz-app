import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/appError.ts';

export interface ErrorResponseBody {
	status: 'fail' | 'error';
	message: string;
	stack?: string;
}

interface HttpError {
	statusCode: number;
	message: string;
}

type KnownError = Error & {
	statusCode?: number;
	status?: number;
	code?: number | string;
	type?: string;
	path?: string;
	value?: unknown;
	keyValue?: Record<string, unknown>;
	errors?: Record<string, { message: string }>;
};

const GENERIC_SERVER_ERROR = 'Coś poszło nie tak. Spróbuj ponownie później.';

const isClientError = (statusCode: number): boolean => statusCode >= 400 && statusCode < 500;

const getValidationMessage = (error: KnownError): string => {
	const fieldErrors = Object.values(error.errors ?? {});
	const messages = fieldErrors.map(fieldError => fieldError.message);

	return messages.join(' ') || error.message;
};

const getDuplicateMessage = (error: KnownError): string => {
	const fields = Object.keys(error.keyValue ?? {}).join(', ');

	if (!fields) {
		return 'Ta wartość jest już zajęta.';
	}
	return `Wartość pola ${fields} jest już zajęta.`;
};

export const toHttpError = (error: unknown): HttpError => {
	const knownError = (error instanceof Error ? error : new Error(String(error))) as KnownError;

	if (knownError.type === 'entity.parse.failed') {
		return { statusCode: 400, message: 'Treść żądania nie jest poprawnym JSON-em.' };
	}
	if (knownError.type === 'entity.too.large') {
		return { statusCode: 413, message: 'Treść żądania jest za duża.' };
	}

	if (knownError.statusCode) {
		return { statusCode: knownError.statusCode, message: knownError.message };
	}

	if (knownError.name === 'CastError') {
		return {
			statusCode: 400,
			message: `Nieprawidłowa wartość pola ${knownError.path}: ${String(knownError.value)}`,
		};
	}

	if (knownError.name === 'ValidationError') {
		return { statusCode: 400, message: getValidationMessage(knownError) };
	}

	if (knownError.code === 11000) {
		return { statusCode: 409, message: getDuplicateMessage(knownError) };
	}

	if (knownError.name === 'TokenExpiredError') {
		return { statusCode: 401, message: 'Token wygasł. Zaloguj się ponownie.' };
	}
	if (knownError.name === 'JsonWebTokenError') {
		return { statusCode: 401, message: 'Nieprawidłowy token. Zaloguj się ponownie.' };
	}

	if (knownError.name === 'MulterError') {
		return { statusCode: 400, message: knownError.message };
	}

	return { statusCode: 500, message: GENERIC_SERVER_ERROR };
};

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
	next(new AppError(`Nie znaleziono ${req.method} ${req.originalUrl} na tym serwerze.`, 404));
};

export const errorHandler = (error: unknown, _req: Request, res: Response, next: NextFunction): void => {
	if (res.headersSent) {
		next(error);
		return;
	}

	const { statusCode, message } = toHttpError(error);
	const isServerError = !isClientError(statusCode);
	const isProduction = process.env.NODE_ENV === 'production';

	if (isServerError) {
		console.error(error);
	}

	const body: ErrorResponseBody = {
		status: isServerError ? 'error' : 'fail',
		message: isServerError && isProduction ? GENERIC_SERVER_ERROR : message,
	};

	if (isServerError && !isProduction && error instanceof Error) {
		body.message = error.message;
		body.stack = error.stack;
	}

	res.status(statusCode).json(body);
};
