import multer, { type FileFilterCallback } from 'multer';
import type { Request } from 'express';
import { AppError } from './appError.ts';

const EVENT_IMAGES_FOLDER = 'public/images/events';

/** Accepts only image files (image/png, image/jpeg, ...). */
const imageFilter = (_req: Request, file: Express.Multer.File, callback: FileFilterCallback): void => {
	if (file.mimetype.startsWith('image')) {
		callback(null, true);
	} else {
		callback(new AppError('This is not an image!', 400));
	}
};

/** Saves the file as e.g. `event-1718000000000-123456789.png` in the event images folder. */
const eventImageStorage = multer.diskStorage({
	destination: EVENT_IMAGES_FOLDER,
	filename: (_req, file, callback) => {
		const extension = file.mimetype.split('/')[1];
		const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;

		callback(null, `event-${uniqueSuffix}.${extension}`);
	},
});

const upload = multer({ storage: eventImageStorage, fileFilter: imageFilter });

export const uploadEventImage = upload.single('image');
