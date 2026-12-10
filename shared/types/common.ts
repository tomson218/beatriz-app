export type ApiStatus = 'success' | 'fail' | 'error';

/**
 * Envelope of every API response: `{ status, message?, data }`.
 * Errors (4xx/5xx) have the `ErrorResponse` shape.
 */
export interface ApiResponse<TData = null> {
	status: ApiStatus;
	message?: string;
	data: TData;
}

/** Response without data, e.g. `{ status: 'success', message: 'Token sent to email!' }`. */
export interface MessageResponse {
	status: ApiStatus;
	message: string;
}

/** Error response (4xx/5xx), e.g. `{ status: 'fail', message: 'Nieprawidłowy e-mail lub hasło.' }` (API messages are in Polish). */
export interface ErrorResponse {
	status: Exclude<ApiStatus, 'success'>;
	message: string;
}

/** List of resources: `{ status, data: { results, [K]: T[] } }`, e.g. `ListResponse<'events', EventDto>`. */
export type ListResponse<K extends string, T> = ApiResponse<{ results: number } & Record<K, T[]>>;

/** Single resource: `{ status, data: { [K]: T } }`, e.g. `ItemResponse<'event', EventDto>`. */
export type ItemResponse<K extends string, T> = ApiResponse<Record<K, T>>;
