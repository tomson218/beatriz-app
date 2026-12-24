import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { fetchFacebookProfile } from '../../../utils/facebookAuth.ts';

vi.mock('axios', () => ({ default: { get: vi.fn() } }));

const tokens = { accessToken: 'fb-token', userID: 'fb-user-1' };
const profile = {
	id: 'fb-user-1',
	name: 'Jan Kowalski',
	email: 'jan@example.com',
	picture: { data: { url: 'https://fb.example/pic.jpg' } },
};

const mockFacebook = (appId: string, me: unknown): void => {
	vi.mocked(axios.get).mockImplementation(async url => ({ data: url.endsWith('/app') ? { id: appId } : me }));
};

describe('fetchFacebookProfile', () => {
	beforeEach(() => {
		vi.stubEnv('FACEBOOK_APP_ID', 'our-app');
		vi.spyOn(console, 'error').mockImplementation(() => {});
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns the profile that Facebook gives for the token', async () => {
		mockFacebook('our-app', profile);

		const result = await fetchFacebookProfile(tokens);
		const expected = profile;

		expect(result).toEqual(expected);
	});

	it.each([
		['the token was issued for another app', 'other-app', profile],
		['the token belongs to another user', 'our-app', { ...profile, id: 'someone-else' }],
		['the user did not share the email', 'our-app', { ...profile, email: undefined }],
	])('returns null when %s', async (_label, appId, me) => {
		mockFacebook(appId, me);

		const result = await fetchFacebookProfile(tokens);
		const expected = null;

		expect(result).toBe(expected);
	});

	it('returns null instead of throwing when Facebook rejects the token', async () => {
		vi.mocked(axios.get).mockRejectedValue(new Error('Invalid OAuth access token'));

		const result = await fetchFacebookProfile(tokens);
		const expected = null;

		expect(result).toBe(expected);
	});

	it('returns null without asking Facebook when the app id is not configured', async () => {
		vi.stubEnv('FACEBOOK_APP_ID', '');

		const result = await fetchFacebookProfile(tokens);
		const expected = null;

		expect(result).toBe(expected);
		expect(axios.get).not.toHaveBeenCalled();
	});
});
