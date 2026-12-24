import axios from 'axios';
import type { FacebookTokens, FacebookUserProfile } from '@beatriz/shared/auth';

const FACEBOOK_GRAPH_URL = 'https://graph.facebook.com';
const PROFILE_FIELDS = 'id,name,email,picture';

/**
 * The profile of the token's owner, read from Facebook, or null when the token is not valid for this app and user.
 * The profile sent by the browser is not used: anyone can put another person's email in it.
 */
export const fetchFacebookProfile = async (tokens: FacebookTokens): Promise<FacebookUserProfile | null> => {
	const appId = process.env.FACEBOOK_APP_ID;

	if (!appId) {
		console.error('FACEBOOK_APP_ID is not set, Facebook login is off.');
		return null;
	}

	try {
		const params = { access_token: tokens.accessToken };
		const app = await axios.get(`${FACEBOOK_GRAPH_URL}/app`, { params });

		if (app.data.id !== appId) {
			return null;
		}

		const profile = await axios.get(`${FACEBOOK_GRAPH_URL}/me`, { params: { ...params, fields: PROFILE_FIELDS } });

		// Facebook leaves the email out when the user did not share it.
		if (profile.data.id !== tokens.userID || !profile.data.email) {
			return null;
		}

		return profile.data;
	} catch (err) {
		// The whole axios error would put the access token into the log.
		console.error('Facebook login failed:', err instanceof Error ? err.message : err);
		return null;
	}
};
