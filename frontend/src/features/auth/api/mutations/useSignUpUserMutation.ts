import axios from 'axios';
import { useMutation } from '@tanstack/react-query';
import { isFailedResponse } from '@/shared/utils/response';
import type { AuthUserRequest, AuthResponse } from '@beatriz/shared/auth';
import { API_URL } from '@/shared/api/apiConfig';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { saveSession } from '@/features/auth/utils/session';

const useSignUpUserMutation = () => {
	const navigate = useNavigate();

	const signUser = async (newUser: AuthUserRequest): Promise<AuthResponse> => {
		const uri = `${API_URL}/auth/signup`;
		const response = await axios.post<AuthResponse>(uri, newUser);
		return response.data;
	};

	return useMutation({
		mutationFn: signUser,

		onSuccess: (data: AuthResponse) => {
			if (isFailedResponse(data)) {
				throw new Error(data.message);
			}
			toast.success('Konto zostało pomyślnie stworzone');
			saveSession(data.data);

			setTimeout(() => {
				navigate('/home');
			}, 2000);
		},

		onError: (error: Error) => {
			console.log(`Błąd:  ${error}`);
			toast.error('Próba stworzenia konta nie powiodła się');
		},
	});
};

export default useSignUpUserMutation;
