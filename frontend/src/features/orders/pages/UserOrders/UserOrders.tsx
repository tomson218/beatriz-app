import { getUserId } from '@/features/auth/utils/session';
import useGetUserOrdersQuery from '@/features/orders/api/queries/useGetUserOrdersQuery';
import Loader from '@/shared/components/libs/Loader/Loader';
import { formattedDateTime } from '@/shared/utils/formatting-date';
import OrderCard from '@/features/orders/components/OrderCard/OrderCard';
import type { OrderDto } from '@beatriz/shared/orders';
import classes from './UserOrders.module.css';

const UserOrders = () => {
	const userId = getUserId();

	const { data: userOrders, isLoading: isUserOrdersLoading } = useGetUserOrdersQuery(userId);

	if (isUserOrdersLoading) {
		return <Loader />;
	}

	return (
		<main className={classes['orders-container']}>
			<h1 className={classes.heading}>Historia zamówień</h1>

			{(!userOrders || userOrders.length === 0) && (
				<p className={classes.empty}>Nie masz jeszcze żadnych zamówień.</p>
			)}

			{userOrders &&
				userOrders.map((order: OrderDto) => (
					<OrderCard key={order._id} order={order} date={formattedDateTime(order.date)} />
				))}
		</main>
	);
};

export default UserOrders;
