import { useState } from 'react';
import useGetTicketsByUserQuery from '@/features/tickets/api/queries/useGetTicketsByUserQuery';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import TicketCard from '@/features/tickets/components/TicketCard/TicketCard';
import { getUserId } from '@/features/auth/utils/session';
import { parseEventDate } from '@/features/events/utils/eventDate';
import { Button } from '@/shared/components/ui/Button/Button';
import Loader from '@/shared/components/libs/Loader/Loader';
import type { TicketDto } from '@beatriz/shared/tickets';
import classes from './Tickets.module.css';

type TicketFilter = 'all' | 'upcoming';

const isUpcoming = (ticket: TicketDto): boolean => {
	const eventDate = parseEventDate(ticket.event?.date ?? '');
	return eventDate > new Date();
};

const Tickets = () => {
	const userId = getUserId() ?? '';
	const { data: allTickets = [], isLoading: isTicketsLoading } = useGetTicketsByUserQuery(userId);
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(userId);

	const [ticketFilter, setTicketFilter] = useState<TicketFilter>('all');

	if (isTicketsLoading || isUserDetailsLoading) {
		return <Loader />;
	}

	const showUpcoming = ticketFilter === 'upcoming';
	const tickets = showUpcoming ? allTickets.filter(isUpcoming) : allTickets;
	const title = showUpcoming ? 'Nadchodzące bilety' : 'Wszystkie bilety';
	const emptyMessage = showUpcoming ? 'Brak nadchodzących biletów' : 'Brak zakupionych biletów';

	return (
		<main>
			<h1 className={classes.title}>{title}</h1>

			<nav className={classes.buttons} aria-label='Filtr biletów'>
				<Button
					variant={showUpcoming ? 'default' : 'outline'}
					aria-pressed={showUpcoming}
					onClick={() => setTicketFilter('upcoming')}>
					Nadchodzące
				</Button>
				<Button
					variant={showUpcoming ? 'outline' : 'default'}
					aria-pressed={!showUpcoming}
					onClick={() => setTicketFilter('all')}>
					Wszystkie
				</Button>
			</nav>

			{tickets.length === 0 && <p className={classes.empty}>{emptyMessage}</p>}

			<section className={classes.tickets}>
				{tickets.map(ticket => (
					<TicketCard key={ticket._id} ticket={ticket} userEmail={userDetails.email} />
				))}
			</section>
		</main>
	);
};

export default Tickets;
