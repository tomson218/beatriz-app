import { getItemSessionStorage, setItemSessionStorage } from '@/shared/utils/sessionStorage';

describe('setItemSessionStorage / getItemSessionStorage', () => {
	it.each([
		['a string', 'token-123'],
		['a number', 42],
		['an object', { id: 'user-1', roles: ['admin'] }],
		['an array', [1, 2, 3]],
	])('saves and reads back %s', (_label, value) => {
		setItemSessionStorage('key', value);

		const result = getItemSessionStorage('key');
		const expected = value;

		expect(result).toEqual(expected);
	});

	it('stores values as JSON', () => {
		setItemSessionStorage('token', 'abc');

		const result = sessionStorage.getItem('token');
		const expected = '"abc"';

		expect(result).toBe(expected);
	});

	it('returns null for a missing key', () => {
		const result = getItemSessionStorage('missing');

		expect(result).toBeNull();
	});

	it('returns a legacy raw (non-JSON) string as it is', () => {
		sessionStorage.setItem('user-id', '6712bb5ae030df46e2e18e66');

		const result = getItemSessionStorage('user-id');
		const expected = '6712bb5ae030df46e2e18e66';

		expect(result).toBe(expected);
	});
});
