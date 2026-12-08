import { ASSET_BASE_URL } from '@/shared/api/apiConfig';

const DEFAULT_USER_PHOTO = 'defaultUser.jpg';

export const getEventImageUrl = (image: string | undefined): string => {
	return `${ASSET_BASE_URL}/images/events/${image}`;
};

export const getUserImageUrl = (photo: string | undefined): string => {
	const fileName = photo || DEFAULT_USER_PHOTO;
	return `${ASSET_BASE_URL}/images/users/${fileName}`;
};
