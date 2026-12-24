import UserModel from '../users/users.model.ts';
import { sendEmail } from '../../utils/email.ts';
import { verifyRefreshToken } from '../../utils/authTokens.ts';
import { fetchFacebookProfile } from '../../utils/facebookAuth.ts';
import { verifyGoogleToken } from '../../utils/googleAuth.ts';
import type { FacebookTokens, FacebookUserProfile } from '@beatriz/shared/auth';
import type { UserDocument } from '../users/users.type.ts';
import type { FacebookData, SignupInput, SocialLoginResult } from './auth.type.ts';
import { AppError } from '../../utils/appError.ts';

const buildWelcomeMessage = (firstName: string): string =>
	`Cześć ${firstName}!\n\nTwoje konto na Beatriz App jest już gotowe, a teraz przed Tobą otwierają się drzwi do koncertów, festiwali, spektakli i wielu innych wyjątkowych wydarzeń. Sprawdź, co już teraz jest w ofercie – może znajdziesz coś, co Cię zainspiruje!\n\nDo zobaczenia na widowni!\n\nZespół Beatriz App`;

const buildFacebookData = (profile: FacebookUserProfile): FacebookData => {
	const [firstName, lastName] = profile.name.split(' ');

	return { id: profile.id, picture: profile.picture.data.url, firstName, lastName };
};

export const registerUser = async ({
	username,
	firstName,
	lastName,
	email,
	password,
	passwordConfirm,
}: SignupInput): Promise<UserDocument> => {
	return UserModel.create({ username, firstName, lastName, email, password, passwordConfirm });
};

export const sendWelcomeEmail = async (user: UserDocument): Promise<void> => {
	await sendEmail({
		email: user.email,
		subject: 'Witamy w Beatriz App',
		message: buildWelcomeMessage(user.firstName ?? ''),
	});
};

export const authenticateUser = async (email: string, password?: string | null): Promise<UserDocument> => {
	if (!email || !password) {
		throw new AppError('Podaj e-mail i hasło.', 400);
	}

	const user = (await UserModel.findOne({ email }).select('+password')) as UserDocument | null;
	const isPasswordCorrect: boolean = user?.password ? await user.correctPassword(password, user.password) : false;

	if (!user || !isPasswordCorrect) {
		throw new AppError('Nieprawidłowy e-mail lub hasło.', 401);
	}

	return user;
};

export const getUserFromRefreshToken = async (refreshToken: string | undefined): Promise<UserDocument> => {
	if (!refreshToken) {
		throw new AppError('Brak tokenu odświeżania.', 401);
	}

	let userId: string;

	try {
		userId = verifyRefreshToken(refreshToken).id;
	} catch {
		throw new AppError('Token odświeżania jest nieprawidłowy lub wygasł.', 401);
	}

	const user: UserDocument | null = await UserModel.findById(userId);

	if (!user) {
		throw new AppError('Nie znaleziono użytkownika dla tokenu odświeżania.', 401);
	}

	return user;
};

export const loginWithGoogle = async (authCode: string): Promise<SocialLoginResult> => {
	const googleAccount = await verifyGoogleToken(authCode);

	if (!googleAccount) {
		throw new AppError('Token jest nieprawidłowy.', 401);
	}

	const { email, sub: googleId } = googleAccount;

	const existingUser: UserDocument | null = await UserModel.findOne({ email });

	if (!existingUser) {
		const user: UserDocument = await UserModel.create({ email, googleId });

		return { user, isNewUser: true };
	}

	if (!existingUser.googleId) {
		existingUser.googleId = googleId;
		await existingUser.save();
	}

	return { user: existingUser, isNewUser: false };
};

export const loginWithFacebook = async (tokens: FacebookTokens): Promise<SocialLoginResult> => {
	const profile = await fetchFacebookProfile(tokens);

	if (!profile) {
		throw new AppError('Token jest nieprawidłowy.', 401);
	}

	const facebookData: FacebookData = buildFacebookData(profile);
	const existingUser: UserDocument | null = await UserModel.findOne({ email: profile.email });

	if (!existingUser) {
		const user: UserDocument = await UserModel.create({ email: profile.email, facebookData });

		return { user, isNewUser: true };
	}

	if (!existingUser.facebookData) {
		existingUser.facebookData = facebookData;
		await existingUser.save();
	}

	return { user: existingUser, isNewUser: false };
};
