import { useForm } from 'react-hook-form';
import useLoginUserMutation from '@/features/auth/api/mutations/useLoginUserMutation';
import AuthLayout from '@/features/auth/components/AuthLayout/AuthLayout';
import { EMAIL_RULES, PASSWORD_RULES } from '@/features/auth/utils/validation';
import Form from '@/shared/components/Form/Form';
import type { LoginRequest } from '@beatriz/shared/auth';

const Login = () => {
	const { mutate: loginUser } = useLoginUserMutation();
	const {
		register,
		handleSubmit,
		formState: { errors },
	} = useForm<LoginRequest>();

	return (
		<AuthLayout
			title='Zaloguj się'
			onSubmit={handleSubmit(data => loginUser(data))}
			footer={{ text: 'Nie masz jeszcze konta?', linkTo: '/register', linkLabel: 'Utwórz swoje konto' }}>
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
			<Form.Button content='Zaloguj się' className='w-full mt-6' />
		</AuthLayout>
	);
};

export default Login;
