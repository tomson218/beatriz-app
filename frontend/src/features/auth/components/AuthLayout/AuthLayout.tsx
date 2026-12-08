import type { FormEventHandler, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Divider from '@mui/material/Divider';
import Form from '@/shared/components/Form/Form';
import { Button } from '@/shared/components/ui/Button/Button';
import SocialMediaLogin from '@/features/auth/components/SocialMediaLogin/SocialMediaLogin';
import classes from './AuthLayout.module.css';

interface AuthLayoutProps {
	title: string;
	onSubmit: FormEventHandler<HTMLFormElement>;
	/** Form fields and the submit button. */
	children: ReactNode;
	footer: { text: string; linkTo: string; linkLabel: string };
}

/** Shared page of the login and sign-up forms: picture, form, social login and a link to the other form. */
const AuthLayout = ({ title, onSubmit, children, footer }: AuthLayoutProps) => (
	<main className={classes.container}>
		<aside className={classes.image}></aside>
		<section className={classes.forms}>
			<h1 className={classes.title}>{title}</h1>
			<Form onSubmit={onSubmit} className={classes['login-form']}>
				{children}
			</Form>

			<Divider sx={{ width: '400px', textAlign: 'center', borderBottom: '1px solid #ccc', margin: '2rem 0' }}>
				<span className={classes['divider-span']}>LUB</span>
			</Divider>

			<SocialMediaLogin />

			<footer className={classes['no-account']}>
				<p>{footer.text}</p>
				<Button variant='link' asChild>
					<Link to={footer.linkTo}>{footer.linkLabel}</Link>
				</Button>
			</footer>
		</section>
		<Toaster position='bottom-right' reverseOrder={false} />
	</main>
);

export default AuthLayout;
