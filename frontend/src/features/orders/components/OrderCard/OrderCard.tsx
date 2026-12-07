import { useState } from 'react';
import { Button } from '@/shared/components/ui/Button/Button';
import { formattedDate, formattedTime } from '@/shared/utils/formatting-date';
import { getNameBlock, getNameTypeTicket } from '@/features/tickets/utils/namingTicket';
import { ORDER_STATUS_LABELS } from '@/features/orders/utils/orderStatus';
import Countdown from '@/features/orders/components/Countdown/Countdown';
import type { OrderDto } from '@beatriz/shared/orders';
import type { BlockType } from '@beatriz/shared/tickets';
import classes from './OrderCard.module.css';

interface OrderCardProps {
	order: OrderDto;
	date: string;
}

const OrderCard = ({ order, date }: OrderCardProps) => {
	const [isExpanded, setIsExpanded] = useState<boolean>(false);

	const handleShowTickets = () => {
		setIsExpanded(!isExpanded);
	};

	const hasNoTickets = order.tickets.length === 0;

	return (
		<article className={classes.order}>
			<header className={classes['order-header']}>
				<h3 className={classes['order-id']}>Zamówienie nr {order._id}</h3>
				<span className={`${classes.status} ${classes[`status-${order.status}`] ?? ''}`}>
					{ORDER_STATUS_LABELS[order.status]}
				</span>
			</header>

			<dl className={classes.details}>
				<div>
					<dt>Łączna cena</dt>
					<dd>
						{order.totalAmount} {order.currency}
					</dd>
				</div>
				<div>
					<dt>Data zamówienia</dt>
					<dd>{date}</dd>
				</div>
				{order.expiresAt && (
					<div>
						<dt>Termin wpłaty</dt>
						<dd>
							{formattedDate(new Date(order.expiresAt))} {formattedTime(new Date(order.expiresAt))}
							{order.status === 'pending' && (
								<>
									<br />
									<Countdown expiresAt={order.expiresAt} />
								</>
							)}
						</dd>
					</div>
				)}
			</dl>

			{hasNoTickets && <p className={classes.muted}>Brak biletów dla tego zamówienia.</p>}

			<Button className={classes['toggle-button']} onClick={handleShowTickets}>
				{isExpanded ? 'Ukryj' : 'Wyświetl'} bilety
			</Button>

			{isExpanded && (
				<section className={classes.tickets}>
					{order.tickets.map((ticket, ticketIndex) => {
						const seating = ticket.seating[0];

						const sector = seating?.sector;
						const block = getNameBlock(seating?.block as BlockType);
						const seat = seating?.seat;
						const ticketType = getNameTypeTicket(String(ticket.type));

						return (
							<section key={ticketIndex} className={classes.ticket}>
								<h4 className={classes['ticket-name']}>{ticket.event?.name}</h4>
								<p>
									Sektor: {sector}, Strefa: {block}
									{seat ? `, Miejsce: ${seat}` : ''}
								</p>
								<p>Typ biletu: {ticketType}</p>
								<p className={classes['ticket-price']}>{ticket.price} PLN</p>
							</section>
						);
					})}
				</section>
			)}
		</article>
	);
};

export default OrderCard;
