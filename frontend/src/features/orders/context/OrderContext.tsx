import { createContext, useEffect, useState, type Dispatch, type SetStateAction, type ReactNode } from 'react';
import type { CartTicket } from '@beatriz/shared/orders';
import { getItemSessionStorage, setItemSessionStorage } from '@/shared/utils/sessionStorage';
import { getOrderTotal } from '@/features/orders/utils/orderTotal';

/** sessionStorage key of the cart; the context writes it on every order change. */
export const ORDER_STORAGE_KEY = 'ORDERS';

export interface OrderContextType {
	order: CartTicket[];
	setOrder: Dispatch<SetStateAction<CartTicket[]>>;
	totalPrice: number;
	setTotalPrice: Dispatch<SetStateAction<number>>;
	discountCode: string | number;
	setDiscountCode: Dispatch<SetStateAction<number | string>>;
}

const OrderContext = createContext<OrderContextType>({
	order: [],
	setOrder: () => {},
	totalPrice: 0,
	setTotalPrice: () => {},
	discountCode: '',
	setDiscountCode: () => {},
});

interface OrderContextProviderProps {
	children: ReactNode;
}

export const OrderContextProvider = ({ children }: OrderContextProviderProps) => {
	const [order, setOrder] = useState<CartTicket[]>(
		() => getItemSessionStorage<CartTicket[]>(ORDER_STORAGE_KEY) ?? [],
	);
	// Not persisted: after a reload it is recomputed from the stored order (prices already include any discount).
	const [totalPrice, setTotalPrice] = useState<number>(() => getOrderTotal(order));
	const [discountCode, setDiscountCode] = useState<string | number>(0);

	useEffect(() => {
		setItemSessionStorage(ORDER_STORAGE_KEY, order);
	}, [order]);

	const orderCtx = {
		order,
		setOrder,
		totalPrice,
		setTotalPrice,
		discountCode,
		setDiscountCode,
	};

	return <OrderContext.Provider value={orderCtx}>{children}</OrderContext.Provider>;
};

export default OrderContext;
