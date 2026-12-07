import { useState } from 'react';
import useGetAllEventsQuery from '@/features/events/api/queries/useGetAllEventsQuery';
import useGetFavouriteEventsQuery from '@/features/events/api/queries/useGetFavoriteEventsQuery';
import useAddEventToFavouriteMutation from '@/features/events/api/mutations/useAddEventToFavouriteMutation';
import useRemoveEventFromFavouriteMutation from '@/features/events/api/mutations/useRemoveEventFromFavouriteMutation';
import EventCard from '@/features/events/components/EventCard/EventCard';
import EventFilters from '@/features/events/components/EventFilters/EventFilters';
import { parseEventDate } from '@/features/events/utils/eventDate';
import { matchesEventFilter } from '@/features/events/utils/eventFilter';
import type { EventFilter } from '@beatriz/shared/events';
import classes from './Home.module.css';

const Home = () => {
	const { data: events, isLoading: isEventsLoading } = useGetAllEventsQuery();

	const { data: favouriteEvents, isLoading: isFavouriteEventsLoading, refetch } = useGetFavouriteEventsQuery();

	const { mutate: addEventToFavourites } = useAddEventToFavouriteMutation(refetch);
	const { mutate: removeEventFromFavourites } = useRemoveEventFromFavouriteMutation(refetch);

	const [filter, setFilter] = useState<EventFilter>({
		date: '',
		name: '',
		star: '',
		minPrice: 0,
		maxPrice: 1000,
		type: [],
		seatRequired: [],
	});

	const isAnyDataLoading = isEventsLoading || isFavouriteEventsLoading;

	if (isAnyDataLoading) {
		return <div>Ładowanie...</div>;
	}

	const filteredEvents = (events ?? [])
		.filter(event => matchesEventFilter(event, filter))
		.toSorted((a, b) => parseEventDate(a.date).getTime() - parseEventDate(b.date).getTime());

	const hasNoFilteredEvents = filteredEvents.length === 0;

	return (
		<main className={classes.container}>
			<EventFilters filter={filter} onFilterChange={setFilter} />

			<section className={classes.events}>
				{events &&
					filteredEvents.map(event => (
						<EventCard
							event={event}
							key={event._id}
							isFavourite={(favouriteEvents ?? []).some(favourite => favourite._id === event._id)}
							onAddToFavourite={addEventToFavourites}
							onRemoveFromFavourite={removeEventFromFavourites}
						/>
					))}

				{hasNoFilteredEvents && <p>Nie znaleziono wydarzeń</p>}
			</section>
		</main>
	);
};

export default Home;
