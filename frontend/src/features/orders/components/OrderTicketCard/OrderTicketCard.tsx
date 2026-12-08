import { formattedDate, formattedTime } from '@/shared/utils/formatting-date';
import { parseEventDate } from '@/features/events/utils/eventDate';
import { getNameTypeTicket, getNameBlock } from '@/features/tickets/utils/namingTicket';
import type { EventDto } from '@beatriz/shared/events';
import type { CartTicket } from '@beatriz/shared/orders';
import { TICKET_TYPES } from '@beatriz/shared/enums/ticketTypes';
import { Label } from '@/shared/components/ui/Label/Label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shared/components/ui/Select/Select';
import { getEventImageUrl } from '@/shared/utils/imageUrl';
import classes from './OrderTicketCard.module.css';

interface OrderTicketCardProps {
	ticket: CartTicket;
	eventDetails: EventDto | undefined;
	onChangePrice?: (price: number) => void;
	isChoice?: boolean;
	isSummary?: boolean;
}

/** One ticket of the cart; on the ticket choice page it also lets the user pick the ticket type. */
const OrderTicketCard = ({ ticket, eventDetails, onChangePrice, isChoice, isSummary }: OrderTicketCardProps) => {
	const prices = eventDetails?.prices;
	if (!eventDetails || !prices) {
		return <p>Ładowanie szczegółów zamówienia...</p>;
	}

	const eventDate = parseEventDate(eventDetails.date);
	const ticketTypeName = getNameTypeTicket(ticket.type);
	const price = ticket.price;

	return (
		<article className={classes['order-item']}>
			<header>
				<h3>{eventDetails.name}</h3>
			</header>
			<p>
				Data: {formattedDate(eventDate)} o {formattedTime(eventDate)}
			</p>
			<figure>
				<img src={getEventImageUrl(eventDetails.image)} alt={eventDetails.name} />
			</figure>
			<section>
				<p>
					<strong>Sektor:</strong> {ticket.sector}
				</p>
				<p>
					<strong>Strefa:</strong> {getNameBlock(ticket.block)}
				</p>
				{ticket.seating && (
					<p>
						<strong>Miejsce:</strong> {ticket.seating}
					</p>
				)}
				{isSummary && (
					<p>
						<strong>Rodzaj biletu:</strong> {ticketTypeName}
						<br />
						<strong>Cena:</strong> {price.toFixed(2)} PLN
					</p>
				)}
			</section>
			{isChoice && onChangePrice && (
				<>
					<Label>Wybierz rodzaj biletu:</Label>
					<Select value={price.toString()} onValueChange={value => onChangePrice(parseFloat(value))}>
						<SelectTrigger>
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TICKET_TYPES.map(type => {
								const typePrice = prices[type] ?? 0;
								return (
									<SelectItem key={type} value={typePrice.toString()}>
										{getNameTypeTicket(type)}: {typePrice.toFixed(2)} PLN
									</SelectItem>
								);
							})}
						</SelectContent>
					</Select>
				</>
			)}
		</article>
	);
};

export default OrderTicketCard;
