import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/appError.ts';

/** Body of every error response: `fail` for client errors (4xx), `error` for server errors (5xx). */
export interface ErrorResponseBody {
	status: 'fail' | 'error';
	message: string;
	stack?: string;
}

interface HttpError {
	statusCode: number;
	message: string;
}

/** Fields that errors from the app and its libraries may carry. */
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

const GENERIC_SERVER_ERROR = 'Something went wrong. Please try again later.';

const isClientError = (statusCode: number): boolean => statusCode >= 400 && statusCode < 500;

/** Joins the messages of a Mongoose validation error, e.g. "Name is required. Date is required." */
const getValidationMessage = (error: KnownError): string => {
	const fieldErrors = Object.values(error.errors ?? {});
	const messages = fieldErrors.map(fieldError => fieldError.message);

	return messages.join(' ') || error.message;
};

/** Names the fields of a unique index violation, e.g. "email is already in use." */
const getDuplicateMessage = (error: KnownError): string => {
	const fields = Object.keys(error.keyValue ?? {}).join(', ');

	return `${fields || 'Value'} is already in use.`;
};

/**
 * Translates an error into an HTTP status and a message safe to show to the client.
 * Checks run from top to bottom; an unknown error becomes a 500.
 */
export const toHttpError = (error: unknown): HttpError => {
	const knownError = (error instanceof Error ? error : new Error(String(error))) as KnownError;

	// Invalid JSON in the request body (body-parser). Checked before `statusCode`: these errors carry one too,
	// but their raw parser messages (e.g. "Unexpected end of JSON input") are not meant for the client.
	if (knownError.type === 'entity.parse.failed') {
		return { statusCode: 400, message: 'The request body is not valid JSON.' };
	}
	if (knownError.type === 'entity.too.large') {
		return { statusCode: 413, message: 'The request body is too large.' };
	}

	// Errors thrown by the app: `new AppError(message, statusCode)`.
	if (knownError.statusCode) {
		return { statusCode: knownError.statusCode, message: knownError.message };
	}

	// Mongoose: a value of the wrong type, e.g. an invalid ObjectId.
	if (knownError.name === 'CastError') {
		return { statusCode: 400, message: `Invalid ${knownError.path}: ${String(knownError.value)}` };
	}

	// Mongoose: schema validation failed.
	if (knownError.name === 'ValidationError') {
		return { statusCode: 400, message: getValidationMessage(knownError) };
	}

	// MongoDB: unique index violation, e.g. an email that is already registered.
	if (knownError.code === 11000) {
		return { statusCode: 409, message: getDuplicateMessage(knownError) };
	}

	// JWT verification failures that reach the handler.
	if (knownError.name === 'TokenExpiredError') {
		return { statusCode: 401, message: 'Your token has expired. Please log in again.' };
	}
	if (knownError.name === 'JsonWebTokenError') {
		return { statusCode: 401, message: 'Invalid token. Please log in again.' };
	}

	// File uploads (Multer), e.g. a file that is too large.
	if (knownError.name === 'MulterError') {
		return { statusCode: 400, message: knownError.message };
	}

	return { statusCode: 500, message: GENERIC_SERVER_ERROR };
};

/** Answers requests to paths that no router handles with a JSON 404 (instead of Express's HTML page). */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
	next(new AppError(`Can't find ${req.method} ${req.originalUrl} on this server.`, 404));
};

/**
 * Last middleware of the app: turns every error passed to `next(error)` into a JSON response.
 * Messages of server errors (5xx) are hidden in production so internal details never leak to the client.
 */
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

	// In development a server error shows its real message and stack to make debugging easier.
	if (isServerError && !isProduction && error instanceof Error) {
		body.message = error.message;
		body.stack = error.stack;
	}

	res.status(statusCode).json(body);
};
