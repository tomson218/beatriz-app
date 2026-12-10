import type { ApiStatus } from '@beatriz/shared/common';

/** Every API response has a `status` field (see `ApiResponse` in `@beatriz/shared/common`). */
export interface StatusResponse {
	status: ApiStatus;
}

/** Checks whether the API response is a success. */
export function isSuccessResponse(response: StatusResponse): boolean {
	return response.status === 'success';
}

/** Checks whether the API response is NOT a success (`fail` or `error`). */
export function isFailedResponse(response: StatusResponse): boolean {
	return !isSuccessResponse(response);
}
