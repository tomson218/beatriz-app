import { Button } from '@/shared/components/ui/Button/Button';
import { useState, useEffect, useContext } from 'react';
import classes from './OrderWithoutSeats.module.css';
import OrderContext, { type OrderContextType } from '@/features/orders/context/OrderContext';
import TicketTypeCounter from '@/features/orders/components/TicketTypeCounter/TicketTypeCounter';
import { getOrderTotal } from '@/features/orders/utils/orderTotal';
import type { EventDto } from '@beatriz/shared/events';
import type { BlockType, TicketType } from '@beatriz/shared/tickets';
import type { CartTicket } from '@beatriz/shared/orders';

type TicketCounts = Record<TicketType, number>;

interface OrderWithoutSeatsProps {
	eventDetails: EventDto;
	block: BlockType;
	sector: string;
	onChangeIsError: (value: boolean) => void;
}

const shouldMoveTicketFromNormal = (prevCounts: TicketCounts, type: TicketType) => {
	return prevCounts.normal > 0 && type !== 'normal';
};

const OrderWithOutSeats = ({ eventDetails, block, sector, onChangeIsError }: OrderWithoutSeatsProps) => {
	const prices = eventDetails.prices ?? {};
	const priceOf = (type: TicketType): number => prices[type] ?? 0;

	const [totalTickets, setTotalTickets] = useState<number>(1);
	const [countTickets, setCountTickets] = useState<TicketCounts>({
		normal: 1,
		child: 0,
		VIP: 0,
	});

	const isError = totalTickets - Object.values(countTickets).reduce((a, b) => a + b, 0) !== 0;

	const canAllocateTicket = (prevCounts: TicketCounts) =>
		Object.values(prevCounts).reduce((sum, count) => sum + count, 0) < totalTickets;

	useEffect(() => {
		onChangeIsError(isError);
	}, [isError, onChangeIsError]);

	const { setOrder, setTotalPrice } = useContext<OrderContextType>(OrderContext);

	const handleTotalIncrement = () => {
		setTotalTickets(prevTotal => prevTotal + 1);
		setCountTickets(prevCounts => ({ ...prevCounts, normal: prevCounts.normal + 1 }));

		setTotalPrice(prevTotalPrice => prevTotalPrice + priceOf('normal'));
	};

	const handleTotalDecrement = () => {
		setTotalTickets(prevTotal => Math.max(prevTotal - 1, 1));
		setCountTickets(prevCounts => {
			const newNormalCount = Math.max(prevCounts.normal - 1, 0);
			return {
				...prevCounts,
				normal: newNormalCount,
			};
		});
	};

	const handleIncrement = (type: keyof typeof countTickets) => {
		setCountTickets(prevCounts => {
			if (canAllocateTicket(prevCounts)) {
				return {
					...prevCounts,
					[type]: prevCounts[type] + 1,
				};
			} else if (shouldMoveTicketFromNormal(prevCounts, type)) {
				return {
					...prevCounts,
					normal: prevCounts.normal - 1,
					[type]: prevCounts[type] + 1,
				};
			} else {
				return prevCounts;
			}
		});
	};

	const handleDecrement = (type: keyof typeof countTickets) => {
		setCountTickets(prevCounts => {
			const newCount = Math.max(prevCounts[type] - 1, 0);
			return {
				...prevCounts,
				[type]: newCount,
			};
		});
	};

	useEffect(() => {
		const newOrder: CartTicket[] = (Object.entries(countTickets) as [TicketType, number][]).flatMap(
			([type, count]) =>
				Array.from({ length: count }, () => ({
					eventId: eventDetails._id,
					price: priceOf(type),
					sector: sector,
					block: block,
					type,
				})),
		);

		setOrder(newOrder);
		setTotalPrice(getOrderTotal(newOrder));
	}, [countTickets, eventDetails, setOrder, setTotalPrice, block, sector]);

	const isEventDetailsMissing = !eventDetails;

	if (isEventDetailsMissing) {
		return <div>Ładowanie...</div>;
	}

	return (
		<section className={classes.container}>
			<article className={classes['numbers-tickets']}>
				<h3>Wybierz liczbę biletów</h3>
				<p>Łączna liczba: {totalTickets}</p>
				<nav className={classes['buttons-group']}>
					<Button onClick={handleTotalIncrement}>Zwiększ</Button>
					<Button onClick={handleTotalDecrement}>Zmniejsz</Button>
				</nav>
			</article>

			<h3 className={classes['section-title']}>Wybierz liczbę danych typów biletów</h3>

			{(Object.entries(prices) as [TicketType, number][]).map(([type, price]) => (
				<TicketTypeCounter
					key={type}
					type={type}
					price={price}
					count={countTickets[type]}
					onIncrement={handleIncrement}
					onDecrement={handleDecrement}
				/>
			))}
		</section>
	);
};

export default OrderWithOutSeats;
