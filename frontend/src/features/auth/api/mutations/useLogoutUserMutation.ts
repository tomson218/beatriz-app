import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import instance from '@/shared/api/apiConfig';
import type { MessageResponse } from '@beatriz/shared/auth';

const useLogoutUserMutation = () => {
	const navigate = useNavigate();

	const logoutUser = async (): Promise<MessageResponse> => {
		const uri = '/auth/logout';
		const response = await instance.post<MessageResponse>(uri);
		return response.data;
	};

	return useMutation({
		mutationFn: logoutUser,

		onSuccess: (data: MessageResponse) => {
			console.log(data);
			sessionStorage.clear();
			toast.success('Pomyślnie wylogowano się');
			setTimeout(() => {
				navigate('/');
			}, 1000);
		},

		onError: (error: unknown) => {
			console.log(error);
			toast.error('Wylogowanie nie powiodło się');
		},
	});
};

export default useLogoutUserMutation;
