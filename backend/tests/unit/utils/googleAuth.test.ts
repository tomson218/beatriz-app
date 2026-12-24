import { generateKeyPairSync } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { verifyGoogleToken } from '../../../utils/googleAuth.ts';

// The real library checks the tokens; only the download of Google's public keys is replaced with a test key.
const createKeys = () =>
	generateKeyPairSync('rsa', {
		modulusLength: 2048,
		publicKeyEncoding: { type: 'spki', format: 'pem' },
		privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
	});
const googleKeys = createKeys();
const attackerKeys = createKeys();

const signToken = (privateKey: string, claims: Record<string, unknown> = {}): string =>
	jwt.sign({ email: 'jan@example.com', email_verified: true, ...claims }, privateKey, {
		algorithm: 'RS256',
		keyid: 'test-key',
		audience: 'our-client-id',
		issuer: 'https://accounts.google.com',
		subject: 'google-123',
		expiresIn: '1h',
	});

describe('verifyGoogleToken', () => {
	beforeEach(() => {
		vi.stubEnv('GOOGLE_CLIENT_ID', 'our-client-id');
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(OAuth2Client.prototype, 'getFederatedSignonCertsAsync').mockResolvedValue({
			certs: { 'test-key': googleKeys.publicKey },
		} as never);
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns the email and id of a token signed by Google', async () => {
		const result = await verifyGoogleToken(signToken(googleKeys.privateKey));
		const expected = { email: 'jan@example.com', sub: 'google-123' };

		expect(result).toEqual(expected);
	});

	it('rejects a forged token with the email of another user', async () => {
		const result = await verifyGoogleToken(signToken(attackerKeys.privateKey, { email: 'admin@example.com' }));
		const expected = null;

		expect(result).toBe(expected);
	});

	it('rejects a token issued for another app', async () => {
		vi.stubEnv('GOOGLE_CLIENT_ID', 'another-client-id');

		const result = await verifyGoogleToken(signToken(googleKeys.privateKey));
		const expected = null;

		expect(result).toBe(expected);
	});

	it('rejects an unverified email', async () => {
		const result = await verifyGoogleToken(signToken(googleKeys.privateKey, { email_verified: false }));
		const expected = null;

		expect(result).toBe(expected);
	});

	it('rejects a malformed token', async () => {
		const result = await verifyGoogleToken('not-a-jwt');
		const expected = null;

		expect(result).toBe(expected);
	});

	it('rejects every token when the client id is not configured', async () => {
		vi.stubEnv('GOOGLE_CLIENT_ID', '');

		const result = await verifyGoogleToken(signToken(googleKeys.privateKey));
		const expected = null;

		expect(result).toBe(expected);
	});
});
