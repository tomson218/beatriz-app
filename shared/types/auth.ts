import type { User, UserDto, UserPassword, UserRole } from '#types/users';
import type { ApiResponse } from '#types/common';

export type { MessageResponse } from '#types/common';

export interface AuthUser {
	_id: string;
	email: string;
	role: UserRole;
}

/** Login and sign-up response: `{ status, data: { accessToken, user } }`. */
export type AuthResponse = ApiResponse<{
	accessToken: string;
	user: UserDto;
}>;

export type RefreshTokenResponse = AuthResponse;

export type AuthUserRequest = Pick<User, 'username' | 'firstName' | 'lastName' | 'email' | 'password'> & {
	passwordConfirm: UserPassword;
};

export type SignUpInputs = AuthUserRequest & { validate: () => void };

export type LoginUserRequest = Pick<User, 'email' | 'password'>;

export type LoginRequest = LoginUserRequest;

export interface GoogleLoginRequest {
	/** Google ID token (JWT credential); the only field the backend reads. */
	authCode: string;
	clientId?: string;
	selectBy?: string;
}

// `type` instead of `interface`: only type aliases have an implicit index signature, so they fit `Record<string, unknown>`
// in `FacebookLoginData` (the Facebook SDK returns objects with extra fields).
export type FacebookTokens = {
	accessToken: string;
	userID: string;
	data_access_expiration_time?: number;
};

export type FacebookUserProfile = {
	id: string;
	name: string;
	email: string;
	picture: { data: { url: string } };
};

export interface FacebookLoginRequest {
	/** The only field the backend reads: it asks Facebook for the profile itself. */
	tokens: FacebookTokens;
	userProfile: FacebookUserProfile;
}

/**
 * State of the Facebook login form: the SDK data arrives in steps (first the tokens, then the profile),
 * and the SDK fields are optional. `isFacebookDataReady` checks that it is complete and narrows the type to `FacebookLoginRequest`.
 */
export interface FacebookLoginData {
	tokens: (Partial<FacebookTokens> & Record<string, unknown>) | null;
	userProfile: (Partial<FacebookUserProfile> & Record<string, unknown>) | null;
}
