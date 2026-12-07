import { setItemSessionStorage } from '@/shared/utils/sessionStorage';
import axios from 'axios';
import { useMutation } from '@tanstack/react-query';
import { isSuccessResponse } from '@/shared/utils/response';
import { API_URL } from '@/shared/api/apiConfig';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import type { GoogleLoginRequest, AuthResponse } from '@beatriz/shared/auth';

const useGoogleLoginMutation = () => {
	const navigate = useNavigate();

	const googleLogin = async (googleDataDetails: GoogleLoginRequest): Promise<AuthResponse> => {
		const uri = `${API_URL}/auth/google`;
		const response = await axios.post<AuthResponse>(uri, googleDataDetails);
		return response.data;
	};

	return useMutation({
		mutationFn: googleLogin,

		onSuccess: (data: AuthResponse) => {
			console.log(data);

			if (isSuccessResponse(data)) {
				setItemSessionStorage('user-id', data.data.user._id);
				setItemSessionStorage('token', data.data.accessToken);
			}

			toast.success('Pomyślne zalogowanie');
			setTimeout(() => {
				navigate('/home');
			}, 2000);
		},

		onError: (error: unknown) => {
			console.log(error);
			toast.error('Nie udało się zalogować');
		},
	});
};

export default useGoogleLoginMutation;
