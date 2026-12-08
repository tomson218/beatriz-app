import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Request, Response } from 'express';

const REFRESH_TOKEN_COOKIE_NAME = 'refreshToken';
const REFRESH_TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/** Zawartość tokenów JWT wystawianych przez aplikację. */
interface TokenPayload {
	id: string;
}

export interface AuthTokens {
	accessToken: string;
	refreshToken: string;
}

const getAccessTokenSecret = (): string => process.env.JWT_SECRET as string;
const getRefreshTokenSecret = (): string => process.env.JWT_REFRESH_SECRET || getAccessTokenSecret();

export const createAuthTokens = (userId: string): AuthTokens => {
	const accessToken: string = jwt.sign({ id: userId }, getAccessTokenSecret(), {
		expiresIn: process.env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
	});
	const refreshToken: string = jwt.sign({ id: userId }, getRefreshTokenSecret(), {
		expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as SignOptions['expiresIn'],
	});

	return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): TokenPayload =>
	jwt.verify(token, getAccessTokenSecret()) as TokenPayload;

export const verifyRefreshToken = (token: string): TokenPayload =>
	jwt.verify(token, getRefreshTokenSecret()) as TokenPayload;

/** Zwraca token z nagłówka `Authorization: Bearer <token>` albo `undefined`, gdy nagłówka brak. */
export const getBearerToken = (req: Request): string | undefined => {
	const authorization: string | undefined = req.headers.authorization;

	if (!authorization?.startsWith('Bearer')) {
		return undefined;
	}
	return authorization.split(' ')[1];
};

/** Odczytuje refresh token z nagłówka `Cookie` (bez zależności od `cookie-parser`). */
export const getRefreshTokenFromRequest = (req: Request): string | undefined => {
	// Header looks like "theme=dark; refreshToken=abc.def"; the value itself may contain "=".
	const cookies: string[] = (req.headers.cookie ?? '').split(';');
	const prefix = `${REFRESH_TOKEN_COOKIE_NAME}=`;
	const refreshTokenCookie = cookies.map(cookie => cookie.trim()).find(cookie => cookie.startsWith(prefix));

	if (!refreshTokenCookie) {
		return undefined;
	}

	const refreshToken = refreshTokenCookie.slice(prefix.length);
	return refreshToken || undefined;
};

const getRefreshTokenCookieOptions = () => {
	const isProduction: boolean = process.env.NODE_ENV === 'production';

	return {
		httpOnly: true,
		secure: isProduction,
		sameSite: isProduction ? ('none' as const) : ('lax' as const),
		path: '/',
		maxAge: REFRESH_TOKEN_MAX_AGE_MS,
	};
};

export const setRefreshTokenCookie = (res: Response, refreshToken: string): void => {
	res.cookie(REFRESH_TOKEN_COOKIE_NAME, refreshToken, getRefreshTokenCookieOptions());
};

export const clearRefreshTokenCookie = (res: Response): void => {
	res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, getRefreshTokenCookieOptions());
};
