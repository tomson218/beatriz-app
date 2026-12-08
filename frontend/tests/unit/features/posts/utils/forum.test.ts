import { isEmptyMessage, isPostAuthor } from '@/features/posts/utils/forum';

describe('isEmptyMessage', () => {
	it.each([
		['', true],
		['   \n\t', true],
		['Hej', false],
		['  Hej  ', false],
	])('%j -> %s', (message, expected) => {
		const result = isEmptyMessage(message);

		expect(result).toBe(expected);
	});
});

describe('isPostAuthor', () => {
	it('returns true for a post of the logged-in user', () => {
		sessionStorage.setItem('user-id', JSON.stringify('user-1'));

		const result = isPostAuthor('user-1');
		const expected = true;

		expect(result).toBe(expected);
	});

	it('returns false for a post of another user', () => {
		sessionStorage.setItem('user-id', JSON.stringify('user-1'));

		const result = isPostAuthor('user-2');
		const expected = false;

		expect(result).toBe(expected);
	});

	it('returns false when nobody is logged in', () => {
		const result = isPostAuthor('user-1');
		const expected = false;

		expect(result).toBe(expected);
	});

	it('supports a user id saved as a raw string (legacy format)', () => {
		sessionStorage.setItem('user-id', 'user-1');

		const result = isPostAuthor('user-1');
		const expected = true;

		expect(result).toBe(expected);
	});
});
