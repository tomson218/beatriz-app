import { useState } from 'react';
import { Check } from 'lucide-react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import { parseEventDate } from '@/features/events/utils/eventDate';
import useGetOccupiedSeatsQuery from '@/features/tickets/api/queries/useGetOccupiedSeatsQuery';
import { Button } from '@/shared/components/ui/Button/Button';
import ErrorDialog from '@/shared/components/ErrorDialog/ErrorDialog';
import Seat from '@/features/tickets/components/Seat/Seat';
import SeatsSummary from '@/features/tickets/components/SeatsSummary/SeatsSummary';
import { formattedDate, formattedTime } from '@/shared/utils/formatting-date';
import { getBlockLabel } from '@/features/tickets/utils/blockLabels';
import {
	parseInitialSelectedSeats,
	isSeatOccupied,
	isSeatSelected,
	hasNoSelectedSeats,
	buildSeatsUrl,
	splitRequestedSeats,
} from '@/features/tickets/utils/seats';
import type { BlockType } from '@beatriz/shared/tickets';
import classes from './Seats.module.css';

const SEAT_COUNT = 100;
/** Seat numbers 1 to 100. */
const SEAT_NUMBERS = Array.from({ length: SEAT_COUNT }, (_emptySlot, index) => index + 1);

const LEGEND = [
	{ modifier: 'free', label: 'Wolne' },
	{ modifier: 'selected', label: 'Wybrane' },
	{ modifier: 'occupied', label: 'Zajęte' },
] as const;

/** Seat plan of one zone. The selected seats live in the URL (`?seats=4,12`). */
const Seats = () => {
	const navigate = useNavigate();
	const location = useLocation();
	const [searchParams] = useSearchParams();
	const eventId = searchParams.get('eventId') ?? '';
	const sector = searchParams.get('sector') ?? '';
	const block = searchParams.get('block') ?? '';

	const {
		data: occupiedSeats,
		isLoading: isOccupiedSeatsLoading,
		isFetching: isOccupiedSeatsFetching,
		refetch: refetchOccupiedSeats,
	} = useGetOccupiedSeatsQuery(eventId, sector, block as BlockType);
	// The plan works without the event details; they only add its name, date and price.
	const { data: eventDetails } = useGetEventByIdQuery(eventId);
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	if (isOccupiedSeatsLoading) {
		return <p>Ładowanie...</p>;
	}

	if (!occupiedSeats) {
		return (
			<section className={classes.error} role='alert'>
				<h1 className={classes['error-title']}>Nie udało się wczytać planu miejsc</h1>
				<p>Sprawdź połączenie z internetem i spróbuj ponownie.</p>
				<Button size='lg' disabled={isOccupiedSeatsFetching} onClick={() => refetchOccupiedSeats()}>
					{isOccupiedSeatsFetching ? 'Wczytywanie...' : 'Spróbuj ponownie'}
				</Button>
			</section>
		);
	}

	const { selectedSeats, unavailableSeats } = splitRequestedSeats(
		parseInitialSelectedSeats(searchParams.get('seats') ?? undefined),
		occupiedSeats,
		SEAT_NUMBERS,
	);
	const unavailableSeatNumbers = unavailableSeats.filter(Number.isFinite);

	const handleToggleSeat = (seat: number) => {
		if (isSeatOccupied(seat, occupiedSeats)) return;

		const updatedSeats = isSeatSelected(seat, selectedSeats)
			? selectedSeats.filter(selectedSeat => selectedSeat !== seat)
			: [...selectedSeats, seat];

		navigate(buildSeatsUrl(location.pathname, eventId, sector, block, updatedSeats), { replace: true });
	};

	const hasNoSeats = hasNoSelectedSeats(selectedSeats);
	const sortedSelectedSeats = selectedSeats.toSorted((a, b) => a - b);
	const nextUrl = hasNoSeats
		? `${location.pathname}${location.search}`
		: buildSeatsUrl('/ticket-choice', eventId, sector, block, sortedSelectedSeats);

	const handleNextClick = () => {
		if (hasNoSeats) setIsDialogOpen(true);
	};

	return (
		<section>
			<h1 className={classes.title}>
				Wybierz miejsca
				<small className={classes.subtitle}>
					{sector} · {getBlockLabel(block)}
				</small>
			</h1>

			{eventDetails && (
				<p className={classes.event}>
					<strong>{eventDetails.name}</strong>
					<br />
					{formattedDate(parseEventDate(eventDetails.date))} o{' '}
					{formattedTime(parseEventDate(eventDetails.date))}
				</p>
			)}

			{unavailableSeatNumbers.length > 0 && (
				<p className={classes.notice} role='status'>
					Tych miejsc nie można wybrać: <strong>{unavailableSeatNumbers.join(', ')}</strong>. Wybierz inne z
					planu.
				</p>
			)}

			<ul className={classes.legend} aria-label='Legenda'>
				{LEGEND.map(({ modifier, label }) => (
					<li key={modifier} className={classes['legend-item']}>
						<span className={`${classes['legend-seat']} ${classes[modifier]}`}>
							{modifier === 'selected' && <Check aria-hidden='true' />}
						</span>
						{label}
					</li>
				))}
			</ul>

			<p className={classes['swipe-hint']}>Przesuń plan w bok, aby zobaczyć wszystkie miejsca.</p>

			<section className={classes.plan} aria-label='Plan miejsc'>
				<div className={classes['plan-content']}>
					<p className={classes.stage}>Scena</p>

					<section className={classes['seats-container']}>
						{SEAT_NUMBERS.map(seatNumber => (
							<Seat
								key={seatNumber}
								seatNumber={seatNumber}
								isSelected={isSeatSelected(seatNumber, selectedSeats)}
								isOccupied={isSeatOccupied(seatNumber, occupiedSeats)}
								onAddSeats={handleToggleSeat}
							/>
						))}
					</section>
				</div>
			</section>

			<SeatsSummary seats={sortedSelectedSeats} normalPrice={eventDetails?.prices?.normal ?? undefined}>
				<Link to={nextUrl}>
					<Button size='lg' className={classes.next} onClick={handleNextClick}>
						Przejdź do wyboru biletów
					</Button>
				</Link>
			</SeatsSummary>

			<ErrorDialog
				isOpen={isDialogOpen}
				onOpenChange={setIsDialogOpen}
				title='Brak wybranego miejsca!!!'
				description='Żeby przejść dalej, musisz najpierw wybrać przynajmniej jedno miejsce siedzące.'
			/>
		</section>
	);
};

export default Seats;
