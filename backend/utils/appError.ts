/**
 * An error with an HTTP status code, e.g. `throw new AppError('No event found with that ID', 404)`.
 * The error handler sends its message to the client with that status.
 */
export class AppError extends Error {
	statusCode: number;

	constructor(message: string, statusCode: number) {
		super(message);
		this.name = 'AppError';
		this.statusCode = statusCode;
	}
}
