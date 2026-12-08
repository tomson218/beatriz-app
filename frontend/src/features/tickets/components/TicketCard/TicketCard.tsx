import { useState } from 'react';
import QRCode from 'react-qr-code';
import { getNameBlock, getNameTypeTicket, getBlockBadgeClass } from '@/features/tickets/utils/namingTicket';
import { Button } from '@/shared/components/ui/Button/Button';
import { getEventImageUrl } from '@/shared/utils/imageUrl';
import { formattedDateTime } from '@/shared/utils/formatting-date';
import calendarIcon from '@/assets/svg/calendar-icon.svg';
import chairIcon from '@/assets/svg/chair-icon.svg';
import type { TicketDto } from '@beatriz/shared/tickets';
import classes from './TicketCard.module.css';

interface TicketCardProps {
	ticket: TicketDto;
	userEmail: string;
}

const TicketCard = ({ ticket, userEmail }: TicketCardProps) => {
	const [isDetailsOpen, setIsDetailsOpen] = useState(false);

	const eventDateTime = formattedDateTime(ticket.event?.date ?? '');
	const { sector, block, seat } = ticket.seating;

	const details = [
		{ label: 'Sektor', value: sector },
		{ label: 'Strefa', value: getNameBlock(block) },
		{ label: 'Miejsce', value: seat },
		{ label: 'Typ biletu', value: getNameTypeTicket(ticket.type) },
		{ label: 'Cena biletu', value: `${ticket.price} PLN` },
		{ label: 'Zakupiono', value: formattedDateTime(ticket.date) },
	];
	// Tickets without a seat (standing zones) skip the "Miejsce" row.
	const visibleDetails = details.filter(detail => detail.value);

	const qrValue = JSON.stringify({
		id: ticket._id,
		eventName: ticket.event?.name,
		date: eventDateTime,
		email: userEmail,
		type: ticket.type,
		price: ticket.price,
		sector,
		block,
		seat,
	});

	return (
		<section className={classes['clickable-card']}>
			<article>
				<header className={classes['article-wrapper']}>
					<figure className={classes['event-figure']}>
						<img
							className={classes['event-image']}
							src={getEventImageUrl(ticket.event?.image)}
							alt={ticket.event?.name}
						/>
					</figure>
				</header>
				<section className={classes['article-body']}>
					<h2>{ticket.event?.name}</h2>

					<time className={classes['event-date-time']}>
						<img src={calendarIcon} alt='Ikona kalendarza' />
						<span>{eventDateTime}</span>
					</time>

					<section className={classes['event-seating']}>
						<img src={chairIcon} alt='Ikona krzesła' />
						<p className={classes['seating-row']}>
							<span className={classes.section}>Sektor {sector}</span>
							<span className={getBlockBadgeClass(block, classes)}>{getNameBlock(block)}</span>

							{seat && <span className={classes.seat}>Miejsce {seat}</span>}
						</p>
					</section>

					<section className={classes['details-section']}>
						<Button className='w-full' onClick={() => setIsDetailsOpen(true)}>
							Pokaż szczegóły biletu
						</Button>
					</section>
				</section>
			</article>

			{isDetailsOpen && (
				<aside className={classes['modal-backdrop']} onClick={() => setIsDetailsOpen(false)}>
					<div
						className={classes['modal-overlay']}
						role='dialog'
						aria-modal='true'
						onClick={e => e.stopPropagation()}>
						<Button
							variant='ghost'
							size='icon'
							className={classes['modal-close']}
							onClick={() => setIsDetailsOpen(false)}
							aria-label='Zamknij'>
							&times;
						</Button>

						<h3 className={classes['modal-title']}>Szczegóły biletu</h3>
						<p className={classes['modal-event']}>{ticket.event?.name}</p>

						<dl className={classes['modal-content']}>
							{visibleDetails.map(({ label, value }) => (
								<div key={label} className={classes['modal-row']}>
									<dt>{label}</dt>
									<dd>{value}</dd>
								</div>
							))}
						</dl>

						<figure className={classes['qr-code']}>
							<QRCode size={256} value={qrValue} viewBox={`0 0 256 256`} />
						</figure>
					</div>
				</aside>
			)}
		</section>
	);
};

export default TicketCard;
