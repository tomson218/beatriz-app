import { Link } from 'react-router-dom';
import { checkEventIsNew } from '@/features/events/utils/checkEventIsNew';
import { parseEventDate } from '@/features/events/utils/eventDate';
import { Card, CardContent, CardFooter } from '@/shared/components/ui/Card/Card';
import { Button } from '@/shared/components/ui/Button/Button';
import { ASSET_BASE_URL } from '@/shared/api/apiConfig';
import { formattedDate, formattedTime } from '@/shared/utils/formatting-date';
import calendarIcon from '@/assets/svg/calendar-icon.svg';
import OutlineHeartIcon from '@/assets/icons/OutlineHeartIcon';
import { EVENT_TYPE_OPTIONS } from '@beatriz/shared/constants/eventTypes';
import type { EventDto } from '@beatriz/shared/events';
import classes from './EventCard.module.css';

interface EventCardProps {
	event: EventDto;
	/** Comes from the favourites query; the parent refetches it after each add or remove. */
	isFavourite: boolean;
	onAddToFavourite?: (id: EventDto['_id']) => void;
	onRemoveFromFavourite: (id: EventDto['_id']) => void;
}

const EventCard = ({ event, isFavourite, onAddToFavourite, onRemoveFromFavourite }: EventCardProps) => {
	const eventDate = parseEventDate(event.date);
	const eventTypeLabel = EVENT_TYPE_OPTIONS.find(option => option.value === event.type)?.label ?? event.type;

	const handleToggleFavourite = () =>
		isFavourite ? onRemoveFromFavourite(event._id) : onAddToFavourite?.(event._id);

	return (
		<Card className={classes.container}>
			<CardContent className={`p-0 ${classes['card-content']}`}>
				<article className={classes['clickable-card']} aria-label={`Wydarzenie ${event.name}`}>
					<section className={classes['article-wrapper']}>
						{checkEventIsNew(eventDate) && <span className={classes.label}>NOWE</span>}

						<figure className={classes['event-figure']}>
							<img
								className={classes['event-image']}
								src={`${ASSET_BASE_URL}/images/events/${event.image}`}
								alt={event.name}
							/>
						</figure>

						<section className={classes['article-body']} aria-labelledby={`event-${event._id}`}>
							<header>
								<p className={classes['event-type']}>{eventTypeLabel}</p>
								<h2 id={`event-${event._id}`}>{event.name}</h2>
							</header>

							<ul className={classes['event-stars']} aria-label='Gatunki wydarzenia'>
								{event.star.map((star, index) => (
									<li key={`${star}-${index}`} className={classes['star-badge']}>
										{star}
									</li>
								))}
							</ul>

							<time className={classes['event-date-time']}>
								<img src={calendarIcon} alt='' aria-hidden='true' />
								<span>
									{formattedDate(eventDate)} {formattedTime(eventDate)}
								</span>
							</time>

							<CardFooter className={`${classes['event-actions']} p-0`}>
								<Button asChild type='button'>
									<Link to={`/event-details/${event._id}`}>Szczegóły</Link>
								</Button>

								<Button asChild type='button' variant='secondary'>
									<Link to={`/forum/${event._id}`}>Forum</Link>
								</Button>

								<Button
									type='button'
									variant='ghost'
									size='icon'
									aria-label={isFavourite ? 'Usuń z ulubionych' : 'Dodaj do ulubionych'}
									onClick={handleToggleFavourite}
									className={classes.iconButton}>
									<OutlineHeartIcon
										className={`${classes.icon} ${isFavourite ? classes.favourite : ''}`}
									/>
								</Button>
							</CardFooter>
						</section>
					</section>
				</article>
			</CardContent>
		</Card>
	);
};

export default EventCard;
