import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { getItemSessionStorage, setItemSessionStorage } from '@/shared/utils/sessionStorage';

/** Request config with a flag that marks a request already retried after refreshing the token. */
type RetriableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v2';
export const ASSET_BASE_URL = import.meta.env.VITE_ASSET_URL ?? 'http://localhost:3000';

const REFRESH_TOKEN_PATH = '/auth/refresh';

const instance = axios.create({ baseURL: API_URL, withCredentials: true });

const isRefreshTokenRequest = (url?: string): boolean => url?.includes(REFRESH_TOKEN_PATH) ?? false;

/** Gets a new access token with the refresh-token cookie and stores it; null when the server gives none. */
export const refreshAccessToken = async (): Promise<string | null> => {
	const response = await instance.post(REFRESH_TOKEN_PATH);
	const accessToken: string | undefined = response.data?.data?.accessToken;

	if (!accessToken) return null;

	setItemSessionStorage('token', accessToken);
	return accessToken;
};

// Every request except the refresh itself carries the current access token.
instance.interceptors.request.use(config => {
	const token = getItemSessionStorage<string>('token');

	if (token && !isRefreshTokenRequest(config.url)) {
		config.headers.Authorization = `Bearer ${token}`;
	}
	return config;
});

// On the first 401 of a request, refresh the token once and repeat the request with it.
instance.interceptors.response.use(undefined, async (error: AxiosError) => {
	const request = error.config as RetriableRequestConfig | undefined;
	const canRetry =
		request && error.response?.status === 401 && !request._retry && !isRefreshTokenRequest(request.url);

	if (canRetry) {
		request._retry = true;
		const newAccessToken = await refreshAccessToken();

		if (newAccessToken) {
			request.headers.Authorization = `Bearer ${newAccessToken}`;
			return instance(request);
		}
	}

	return Promise.reject(error);
});

export default instance;
