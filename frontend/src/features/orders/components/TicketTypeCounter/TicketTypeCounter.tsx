import { Button } from '@/shared/components/ui/Button/Button';
import { Label } from '@/shared/components/ui/Label/Label';
import { getNameTypeTicket } from '@/features/tickets/utils/namingTicket';
import type { TicketType } from '@beatriz/shared/tickets';
import classes from './TicketTypeCounter.module.css';

interface TicketTypeCounterProps {
	type: TicketType;
	price: number;
	count: number;
	onIncrement: (type: TicketType) => void;
	onDecrement: (type: TicketType) => void;
}

/** Card with the number of tickets of one type, their total and +/- buttons. */
const TicketTypeCounter = ({ type, price, count, onIncrement, onDecrement }: TicketTypeCounterProps) => (
	<article className={classes['tickets-type']}>
		<Label>
			{getNameTypeTicket(type)}: {price} PLN
		</Label>
		<p className={classes['ticket-count']}>Liczba biletów: {count}</p>
		<p className={classes['ticket-total']}>Łączna cena: {count * price} PLN</p>
		<nav className={classes['ticket-buttons']}>
			<Button variant='destructive' onClick={() => onDecrement(type)}>
				Zmniejsz
			</Button>
			<Button variant='secondary' onClick={() => onIncrement(type)}>
				Zwiększ
			</Button>
		</nav>
	</article>
);

export default TicketTypeCounter;
