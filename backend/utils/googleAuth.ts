import { OAuth2Client } from 'google-auth-library';
import type { GoogleTokenPayload } from '../modules/auth/auth.type.ts';

const client = new OAuth2Client();

/** The email and id from a Google ID token, or null when Google did not sign it for this app or the email is unverified. */
export const verifyGoogleToken = async (idToken: string): Promise<GoogleTokenPayload | null> => {
	const audience = process.env.GOOGLE_CLIENT_ID;

	// Without an audience the library would accept tokens issued for any other app.
	if (!audience) {
		console.error('GOOGLE_CLIENT_ID is not set, Google login is off.');
		return null;
	}

	try {
		const ticket = await client.verifyIdToken({ idToken, audience });
		const payload = ticket.getPayload();

		if (!payload?.email || !payload.email_verified) {
			return null;
		}

		return { email: payload.email, sub: payload.sub };
	} catch (err) {
		console.error(err);
		return null;
	}
};
