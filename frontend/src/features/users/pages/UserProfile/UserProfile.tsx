import { Link } from 'react-router-dom';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import { getUserId } from '@/features/auth/utils/session';
import Loader from '@/shared/components/libs/Loader/Loader';
import { Button } from '@/shared/components/ui/Button/Button';
import { ASSET_BASE_URL } from '@/shared/api/apiConfig';
import classes from './UserProfile.module.css';

const UserProfile = () => {
	const { data: userDetails, isLoading: isUserLoading } = useGetUserByIdQuery(getUserId() ?? '');

	if (isUserLoading) {
		return <Loader />;
	}

	const details = [
		{ label: 'Nazwa użytkownika', value: userDetails?.username },
		{ label: 'Imię', value: userDetails?.firstName },
		{ label: 'Nazwisko', value: userDetails?.lastName },
		{ label: 'E-mail', value: userDetails?.email },
	];

	return (
		<main className={classes['user-profile-page']}>
			<h1 className={classes.title}>Profil użytkownika</h1>
			<figure className={classes['user-photo-wrapper']}>
				<img
					src={`${ASSET_BASE_URL}/images/users/${userDetails?.photo}`}
					alt='Zdjęcie profilu'
					className={classes['user-photo']}
				/>
			</figure>
			<ul className={classes.list}>
				{details.map(({ label, value }) => (
					<li key={label} className={classes['list-item']}>
						{label}: {value}
					</li>
				))}
			</ul>
			<nav className={classes['button-group']}>
				<Button asChild className={classes['profile-button']}>
					<Link to='/update-userdetails'>Edytuj</Link>
				</Button>
				{/* TODO: wire to DELETE /users/me (needs a confirmation dialog). */}
				<Button variant='destructive' className={classes['profile-button']}>
					Usuń
				</Button>
			</nav>
		</main>
	);
};

export default UserProfile;
