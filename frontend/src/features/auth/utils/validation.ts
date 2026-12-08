/** Minimum length of every text field of the login and sign-up forms. */
export const MIN_FIELD_LENGTH = 8;

/** react-hook-form rules for a required field with at least MIN_FIELD_LENGTH characters. */
export const requiredMinLength = (requiredMessage: string, minLengthMessage: string) => ({
	required: requiredMessage,
	minLength: { value: MIN_FIELD_LENGTH, message: minLengthMessage },
});

export const EMAIL_RULES = requiredMinLength(
	'Adres e-mail jest wymagany',
	`Adres e-mail musi zawierać co najmniej ${MIN_FIELD_LENGTH} znaków`,
);

export const PASSWORD_RULES = requiredMinLength(
	'Hasło jest wymagane',
	`Hasło musi składać się z co najmniej ${MIN_FIELD_LENGTH} znaków`,
);
