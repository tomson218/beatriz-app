import { Link } from 'react-router-dom';
import useLogoutUserMutation from '@/features/auth/api/mutations/useLogoutUserMutation';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import { getUserId, isLoggedIn } from '@/features/auth/utils/session';
import { Button } from '@/shared/components/ui/Button/Button';
import { Label } from '@/shared/components/ui/Label/Label';
import classes from './Navbar.module.css';

const NAV_LINKS = [
	{ to: '/home', label: 'Strona główna' },
	{ to: '/favourite', label: 'Ulubione' },
	{ to: '/tickets', label: 'Bilety' },
	{ to: '/user-orders', label: 'Zamówienia' },
	{ to: '/user-profile', label: 'Profil' },
];

const Navbar = () => {
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(getUserId());
	const { mutate: logout } = useLogoutUserMutation();

	if (isUserDetailsLoading) {
		return <div>Ładowanie...</div>;
	}

	const links =
		userDetails?.role === 'admin' ? [...NAV_LINKS, { to: '/admin-panel', label: 'Panel admina' }] : NAV_LINKS;

	return (
		<section className={classes['top-nav']}>
			<span className={classes.logo}>Beatriz App</span>
			{/* CSS-only burger menu: the hidden checkbox toggles the list on small screens. */}
			<input id='menu-toggle' className={classes['menu-toggle']} type='checkbox' />
			<Label className={classes['menu-button-container']} htmlFor='menu-toggle'>
				<div className={classes['menu-button']}></div>
			</Label>

			<nav className={classes.menu}>
				{links.map(({ to, label }) => (
					<Link key={to} to={to}>
						{label}
					</Link>
				))}

				{isLoggedIn() && (
					<Link to='/'>
						<Button variant='ghost' className={classes.logout} onClick={() => logout()}>
							Wyloguj się
						</Button>
					</Link>
				)}
			</nav>
		</section>
	);
};

export default Navbar;
