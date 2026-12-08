import { useState } from 'react';
import useGetTicketsByUserQuery from '@/features/tickets/api/queries/useGetTicketsByUserQuery';
import useGetUserByIdQuery from '@/features/users/api/queries/useGetUserByIdQuery';
import Ticket from '@/features/tickets/components/Ticket/Ticket';
import { getUserId } from '@/features/auth/utils/session';
import { parseEventDate } from '@/features/events/utils/eventDate';
import Loader from '@/shared/components/libs/Loader/Loader';
import type { TicketDto } from '@beatriz/shared/tickets';
import classes from './Tickets.module.css';

const TICKET_FILTERS = [
	{
		value: 'upcoming',
		label: 'Nadchodzące',
		title: 'Nadchodzące bilety',
		empty: 'Brak nadchodzących biletów',
		matches: (ticket: TicketDto) => parseEventDate(ticket.event?.date ?? '') > new Date(),
	},
	{
		value: 'all',
		label: 'Wszystkie',
		title: 'Wszystkie bilety',
		empty: 'Brak zakupionych biletów',
		matches: () => true,
	},
] as const;

type TicketFilter = (typeof TICKET_FILTERS)[number]['value'];

const Tickets = () => {
	const userId = getUserId() ?? '';
	const { data: allTickets = [], isLoading: isTicketsLoading } = useGetTicketsByUserQuery(userId);
	const { data: userDetails, isLoading: isUserDetailsLoading } = useGetUserByIdQuery(userId);

	const [ticketFilter, setTicketFilter] = useState<TicketFilter>('all');

	if (isTicketsLoading || isUserDetailsLoading) {
		return <Loader />;
	}

	const activeFilter = TICKET_FILTERS.find(({ value }) => value === ticketFilter)!;
	const tickets = allTickets.filter(activeFilter.matches);

	return (
		<main>
			<h1 className={classes.title}>{activeFilter.title}</h1>

			<nav className={classes.buttons} aria-label='Filtr biletów'>
				{TICKET_FILTERS.map(({ value, label }) => (
					<button
						key={value}
						type='button'
						className={`${classes['filter-button']} ${ticketFilter === value ? classes.active : ''}`}
						aria-pressed={ticketFilter === value}
						onClick={() => setTicketFilter(value)}>
						{label}
					</button>
				))}
			</nav>

			{tickets.length === 0 && <p className={classes.empty}>{activeFilter.empty}</p>}

			<section className={classes.tickets}>
				{tickets.map(ticket => (
					<Ticket key={ticket._id} ticket={ticket} userEmail={userDetails.email} />
				))}
			</section>
		</main>
	);
};

export default Tickets;
