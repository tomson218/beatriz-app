import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import useUpdateUserDetailsMutation from '@/features/users/api/mutations/useUpdateUserDetailsMutation';
import { getUserId } from '@/features/auth/utils/session';
import { EMAIL_RULES, MIN_FIELD_LENGTH, requiredMinLength } from '@/features/auth/utils/validation';
import Form from '@/shared/components/Form/Form';
import { Button } from '@/shared/components/ui/Button/Button';
import type { UpdateMeRequest } from '@beatriz/shared/users';
import classes from './UpdateUserDetails.module.css';

const NAME_FIELDS = [
	{ id: 'username', label: 'Nazwa użytkownika', required: 'Nazwa użytkownika jest wymagana' },
	{ id: 'firstName', label: 'Imię', required: 'Imię jest wymagane' },
	{ id: 'lastName', label: 'Nazwisko', required: 'Nazwisko jest wymagane' },
] as const;

/** Edit form of the logged-in user's details, prefilled from the server. */
const UpdateUserDetails = () => {
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(getUserId());
	const { mutate: updateUser } = useUpdateUserDetailsMutation();
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors },
	} = useForm<UpdateMeRequest>();

	useEffect(() => {
		if (userDetails) {
			const { username, firstName, lastName, email } = userDetails;
			reset({ username, firstName, lastName, email });
		}
	}, [userDetails, reset]);

	if (isUserDetailsLoading) {
		return <p>Ładowanie...</p>;
	}

	return (
		<Form onSubmit={handleSubmit(data => updateUser(data))}>
			{NAME_FIELDS.map(({ id, label, required }) => (
				<Form.Input
					key={id}
					labelText={label}
					inputId={id}
					placeholder={label}
					register={register}
					errorMessage={errors[id]?.message}
					validation={requiredMinLength(
						required,
						`${label} musi składać się z co najmniej ${MIN_FIELD_LENGTH} znaków`,
					)}
					className={classes['input-form']}
				/>
			))}
			<Form.Input
				labelText='Email'
				inputId='email'
				type='email'
				placeholder='Adres e-mail'
				register={register}
				errorMessage={errors.email?.message}
				validation={EMAIL_RULES}
				className={classes['input-form']}
			/>

			<Button type='submit'>Zaktualizuj</Button>
		</Form>
	);
};

export default UpdateUserDetails;
