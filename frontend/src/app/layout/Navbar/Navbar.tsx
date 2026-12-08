import { Link } from 'react-router-dom';
import useLogoutUserMutation from '@/features/auth/api/mutations/useLogoutUserMutation';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import { getUserId, isLoggedIn } from '@/features/auth/utils/session';
import { Button } from '@/shared/components/ui/Button/Button';
import { Label } from '@/shared/components/ui/Label/Label';
import classes from './Navbar.module.css';

const Navbar = () => {
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(getUserId());
	const { mutate: logout } = useLogoutUserMutation();

	if (isUserDetailsLoading) {
		return <div>Ładowanie...</div>;
	}

	const isAdmin = userDetails?.role === 'admin';

	return (
		<section className={classes['top-nav']}>
			<span className={classes.logo}>Beatriz App</span>
			{/* CSS-only burger menu: the hidden checkbox toggles the list on small screens. */}
			<input id='menu-toggle' className={classes['menu-toggle']} type='checkbox' />
			<Label className={classes['menu-button-container']} htmlFor='menu-toggle'>
				<div className={classes['menu-button']}></div>
			</Label>

			<nav className={classes.menu}>
				<Link to='/home'>Strona główna</Link>
				<Link to='/favourite'>Ulubione</Link>
				<Link to='/tickets'>Bilety</Link>
				<Link to='/user-orders'>Zamówienia</Link>
				<Link to='/user-profile'>Profil</Link>
				{isAdmin && <Link to='/admin-panel'>Panel admina</Link>}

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
