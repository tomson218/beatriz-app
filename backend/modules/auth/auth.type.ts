import type { AuthUserRequest, FacebookUserProfile } from '@beatriz/shared/auth';
import type { User } from '@beatriz/shared/users';
import type { UserDocument } from '../users/users.type.ts';

export type GoogleTokenPayload = Pick<User, 'email'> & {
	sub: string;
};

export type FacebookData = Pick<FacebookUserProfile, 'id'> &
	Pick<AuthUserRequest, 'firstName' | 'lastName'> & {
		picture: string;
	};

export interface SocialLoginResult {
	user: UserDocument;
	isNewUser: boolean;
}

export type SignupInput = Pick<
	AuthUserRequest,
	'username' | 'firstName' | 'lastName' | 'email' | 'password' | 'passwordConfirm'
>;
