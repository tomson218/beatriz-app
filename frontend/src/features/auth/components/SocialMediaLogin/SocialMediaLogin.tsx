import { useEffect, useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import FacebookLogin from '@greatsumini/react-facebook-login';
import useFacebookLoginMutation from '@/features/auth/api/mutations/useFacebookLoginMutation';
import useGoogleLoginMutation from '@/features/auth/api/mutations/useGoogleLoginMutation';
import { isFacebookDataReady } from '@/features/auth/utils/auth';
import type { FacebookLoginData } from '@beatriz/shared/auth';
import classes from './SocialMediaLogin.module.css';

const FACEBOOK_APP_ID = import.meta.env.VITE_FACEBOOK_APP_ID;

const SocialMediaLogin = () => {
	const { mutate: facebookLogin } = useFacebookLoginMutation();
	const { mutate: googleLogin } = useGoogleLoginMutation();

	// Facebook returns the token and the profile in two separate callbacks; log in once both have arrived.
	const [facebookData, setFacebookData] = useState<FacebookLoginData>({ tokens: null, userProfile: null });

	useEffect(() => {
		if (isFacebookDataReady(facebookData)) {
			facebookLogin(facebookData);
		}
	}, [facebookData, facebookLogin]);

	return (
		<section>
			<section className={classes.googleLogin}>
				<GoogleLogin
					width='400px'
					onSuccess={({ credential, clientId, select_by }) => {
						if (credential) googleLogin({ authCode: credential, clientId, selectBy: select_by });
					}}
					onError={() => console.error('Logowanie przez Google nie powiodło się')}
					useOneTap
				/>
			</section>
			<aside className={classes['facebook-login-container']}>
				<FacebookLogin
					appId={FACEBOOK_APP_ID}
					onSuccess={tokens => setFacebookData(prevData => ({ ...prevData, tokens }))}
					onProfileSuccess={userProfile => setFacebookData(prevData => ({ ...prevData, userProfile }))}
					onFail={error => console.error('Logowanie przez Facebooka nie powiodło się', error)}
					className={classes['facebook-button']}
				/>
			</aside>
		</section>
	);
};

export default SocialMediaLogin;
