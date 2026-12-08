import { Button } from '@/shared/components/ui/Button/Button';
import { useState, useEffect, useContext } from 'react';
import classes from './OrderWithoutSeats.module.css';
import OrderContext, { type OrderContextType } from '@/features/orders/context/OrderContext';
import TicketTypeCounter from '@/features/orders/components/TicketTypeCounter/TicketTypeCounter';
import { getOrderTotal } from '@/features/orders/utils/orderTotal';
import type { EventDto } from '@beatriz/shared/events';
import type { BlockType, TicketType } from '@beatriz/shared/tickets';
import type { CartTicket } from '@beatriz/shared/orders';
import { TICKET_TYPES } from '@beatriz/shared/enums/ticketTypes';

type TicketCounts = Record<TicketType, number>;

interface OrderWithoutSeatsProps {
	eventDetails: EventDto;
	block: BlockType;
	sector: string;
	onChangeIsError: (value: boolean) => void;
}

const countAllTickets = (counts: TicketCounts): number => {
	return counts.normal + counts.VIP + counts.child;
};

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

	// The ticket types must add up to the chosen total.
	const isError = countAllTickets(countTickets) !== totalTickets;

	const canAllocateTicket = (prevCounts: TicketCounts) => countAllTickets(prevCounts) < totalTickets;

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
		// One cart ticket per chosen ticket, e.g. 2 normal + 1 child gives 3 tickets.
		const createTickets = (type: TicketType): CartTicket[] => {
			const ticket = { eventId: eventDetails._id, price: priceOf(type), sector, block, type };
			return Array.from({ length: countTickets[type] }, () => ({ ...ticket }));
		};
		const newOrder = [...createTickets('normal'), ...createTickets('VIP'), ...createTickets('child')];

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

			{TICKET_TYPES.map(type => (
				<TicketTypeCounter
					key={type}
					type={type}
					price={priceOf(type)}
					count={countTickets[type]}
					onIncrement={handleIncrement}
					onDecrement={handleDecrement}
				/>
			))}
		</section>
	);
};

export default OrderWithOutSeats;
