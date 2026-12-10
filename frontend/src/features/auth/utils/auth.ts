import type { FacebookLoginData, FacebookLoginRequest } from '@beatriz/shared/auth';

/**
 * Checks whether the Facebook login data is complete (the token, and the profile with its IDs and email).
 */
export function isFacebookDataReady(data: FacebookLoginData): data is FacebookLoginRequest {
	const { tokens, userProfile } = data;

	return Boolean(tokens?.accessToken && tokens.userID && userProfile?.id && userProfile.email);
}
