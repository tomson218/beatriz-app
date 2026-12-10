import { useForm } from 'react-hook-form';
import useSignUpUserMutation from '@/features/auth/api/mutations/useSignUpUserMutation';
import AuthLayout from '@/features/auth/components/AuthLayout/AuthLayout';
import { EMAIL_RULES, MIN_FIELD_LENGTH, PASSWORD_RULES, requiredMinLength } from '@/features/auth/utils/validation';
import Form from '@/shared/components/Form/Form';
import type { SignUpInputs } from '@beatriz/shared/auth';

const NAME_FIELDS = [
	{ id: 'username', label: 'Nazwa użytkownika', required: 'Nazwa użytkownika jest wymagana' },
	{ id: 'firstName', label: 'Imię', required: 'Imię jest wymagane' },
	{ id: 'lastName', label: 'Nazwisko', required: 'Nazwisko jest wymagane' },
] as const;

const Register = () => {
	const { mutate: signUpUser } = useSignUpUserMutation();
	const {
		register,
		handleSubmit,
		watch,
		formState: { errors },
	} = useForm<SignUpInputs>();

	return (
		<AuthLayout
			title='Zarejestruj się'
			onSubmit={handleSubmit(data => signUpUser(data))}
			footer={{ text: 'Masz już konto?', linkTo: '/', linkLabel: 'Zaloguj się' }}>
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
				/>
			))}
			<Form.Input
				labelText='Email'
				inputId='email'
				type='email'
				placeholder='E-mail'
				register={register}
				errorMessage={errors.email?.message}
				validation={EMAIL_RULES}
			/>
			<Form.Input
				labelText='Hasło'
				inputId='password'
				type='password'
				placeholder='Hasło'
				register={register}
				errorMessage={errors.password?.message}
				validation={PASSWORD_RULES}
			/>
			<Form.Input
				labelText='Potwierdzenie hasła'
				inputId='passwordConfirm'
				type='password'
				placeholder='Potwierdzenie hasła'
				register={register}
				errorMessage={errors.passwordConfirm?.message}
				validation={{
					required: 'Potwierdzenie hasła jest wymagane',
					validate: value => value === watch('password') || 'Hasła nie są takie same',
				}}
			/>
			<Form.Button content='Utwórz konto' className='w-full mt-6' />
		</AuthLayout>
	);
};

export default Register;
