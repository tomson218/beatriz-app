import { getItemSessionStorage, setItemSessionStorage } from '@/shared/utils/sessionStorage';
import type { UserDto } from '@beatriz/shared/users';

const TOKEN_KEY = 'token';
const USER_ID_KEY = 'user-id';

interface Session {
	accessToken: string;
	user: Pick<UserDto, '_id'>;
}

/** Id of the logged-in user, read fresh on every call (it changes on login and logout). */
export const getUserId = (): string | null => getItemSessionStorage<string>(USER_ID_KEY);

export const isLoggedIn = (): boolean => Boolean(getItemSessionStorage<string>(TOKEN_KEY));

/** Keeps the access token and user id after a successful login or sign-up. */
export const saveSession = ({ accessToken, user }: Session): void => {
	setItemSessionStorage(TOKEN_KEY, accessToken);
	setItemSessionStorage(USER_ID_KEY, user._id);
};
