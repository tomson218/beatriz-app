import { useParams, Link } from 'react-router-dom';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import useGetFavouriteEventsQuery from '@/features/events/api/queries/useGetFavoriteEventsQuery';
import useAddEventToFavouriteMutation from '@/features/events/api/mutations/useAddEventToFavouriteMutation';
import useRemoveEventFromFavouriteMutation from '@/features/events/api/mutations/useRemoveEventFromFavouriteMutation';
import { parseEventDate } from '@/features/events/utils/eventDate';
import { Button } from '@/shared/components/ui/Button/Button';
import { ASSET_BASE_URL } from '@/shared/api/apiConfig';
import { formattedDate, formattedTime } from '@/shared/utils/formatting-date';
import calendarIcon from '@/assets/svg/calendar-icon.svg';
import classes from './EventDetails.module.css';

const EventDetails = () => {
	const { eventId = '' } = useParams();

	const { data: eventDetails, isLoading: isEventLoading } = useGetEventByIdQuery(eventId);
	const { data: favouriteEvents = [], isLoading: isFavouritesLoading, refetch } = useGetFavouriteEventsQuery();
	const { mutate: addToFavourites } = useAddEventToFavouriteMutation(refetch);
	const { mutate: removeFromFavourites } = useRemoveEventFromFavouriteMutation(refetch);

	if (isEventLoading || isFavouritesLoading) {
		return <div>Ładowanie...</div>;
	}

	if (!eventDetails) {
		return <p>Nie udało się załadować szczegółów wydarzenia.</p>;
	}

	// Both mutations refetch the favourites, so this stays in sync with the server.
	const isFavourite = favouriteEvents.some(({ _id }) => _id === eventId);
	const eventDate = parseEventDate(eventDetails.date);

	const handleToggleFavourite = () => (isFavourite ? removeFromFavourites(eventId) : addToFavourites(eventId));

	return (
		<main>
			<h1 className={classes.heading}>Szczegóły wydarzenia</h1>

			<section className={classes.card}>
				<figure className={classes['image-container']}>
					<img src={`${ASSET_BASE_URL}/images/events/${eventDetails.image}`} alt={eventDetails.name} />
				</figure>

				<article className={classes.content}>
					<p className={classes['event-title']}>
						{eventDetails.name} - {eventDetails.star.join(', ')}
					</p>
					<time className={classes['event-date']}>
						<img src={calendarIcon} alt='' aria-hidden='true' />
						<span>
							{formattedDate(eventDate)} {formattedTime(eventDate)}
						</span>
					</time>
					<p className={classes['event-description']}>{eventDetails.description}</p>
					<p className={classes['event-ticket']}>
						Bilety już od:{' '}
						<span className={classes['discount-price']}>{eventDetails.prices?.normal} PLN</span>
					</p>
					<nav className={classes['action-buttons']}>
						<Button variant={isFavourite ? 'destructive' : 'default'} onClick={handleToggleFavourite}>
							{isFavourite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
						</Button>
						<Button variant='secondary' asChild>
							<Link to={`/forum/${eventId}`}>Przejdź na forum</Link>
						</Button>
						<Button asChild>
							<Link to={`/hall?eventId=${eventId}`}>Wybierz sektor hali</Link>
						</Button>
					</nav>
				</article>
			</section>
		</main>
	);
};

export default EventDetails;
