import nodemailer, { type SendMailOptions } from 'nodemailer';

interface EmailOptions {
	email: string;
	subject: string;
	/** Plain-text body. */
	message?: string;
	html?: string;
	attachments?: SendMailOptions['attachments'];
}

/** Sends an email from the app's Gmail account. */
export const sendEmail = async ({ email, subject, message, html, attachments }: EmailOptions): Promise<void> => {
	const transporter = nodemailer.createTransport({
		service: 'gmail',
		host: 'smtp.gmail.com',
		auth: {
			user: process.env.GOOGLE_MAIL_USERNAME,
			pass: process.env.GOOGLE_MAIL_PASSWORD,
		},
	});

	await transporter.sendMail({
		from: process.env.GOOGLE_MAIL_USERNAME,
		to: email,
		subject,
		text: message,
		html,
		attachments,
	});
};
