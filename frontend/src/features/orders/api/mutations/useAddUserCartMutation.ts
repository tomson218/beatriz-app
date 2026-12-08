import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import instance from '@/shared/api/apiConfig';
import type { AddCartRequest, AddCartResponse } from '@beatriz/shared/users';

const useAddUserCartMutation = () => {
	const addUserCart = async (cart: AddCartRequest['cart']): Promise<AddCartResponse> => {
		const uri = '/users/me/cart';
		const payload: AddCartRequest = { cart };
		const response = await instance.put<AddCartResponse>(uri, payload);
		return response.data;
	};

	return useMutation({
		mutationFn: addUserCart,
		onSuccess: () => {
			toast.success('Pomyślnie dodano do koszyka');
		},

		onError: (error: unknown) => {
			console.error(error);
			toast.error('Nie udało się dodać do koszyka');
		},
	});
};

export default useAddUserCartMutation;
