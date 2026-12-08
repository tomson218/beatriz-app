import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import useGetOccupiedSeatsQuery from '@/features/tickets/api/queries/useGetOccupiedSeatsQuery';
import { Button } from '@/shared/components/ui/Button/Button';
import ErrorDialog from '@/shared/components/ErrorDialog/ErrorDialog';
import Seat from '@/features/tickets/components/Seat/Seat';
import { getBlockLabel } from '@/features/tickets/utils/blockLabels';
import {
	parseInitialSelectedSeats,
	isSeatOccupied,
	isSeatSelected,
	hasNoSelectedSeats,
	buildSeatsUrl,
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
	const selectedSeats = parseInitialSelectedSeats(searchParams.get('seats') ?? undefined);

	const { data: occupiedSeats, isLoading: isOccupiedSeatsLoading } = useGetOccupiedSeatsQuery(
		eventId,
		sector,
		block as BlockType,
	);
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const handleToggleSeat = (seat: number) => {
		if (isSeatOccupied(seat, occupiedSeats)) return;

		const updatedSeats = isSeatSelected(seat, selectedSeats)
			? selectedSeats.filter(selectedSeat => selectedSeat !== seat)
			: [...selectedSeats, seat];

		navigate(buildSeatsUrl(location.pathname, eventId, sector, block, updatedSeats), { replace: true });
	};

	if (isOccupiedSeatsLoading) {
		return <p>Ładowanie...</p>;
	}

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

			<section className={classes.plan}>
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
			</section>

			<footer className={classes.footer}>
				<ul className={classes.legend} aria-label='Legenda'>
					{LEGEND.map(({ modifier, label }) => (
						<li key={modifier} className={classes['legend-item']}>
							<span className={`${classes['legend-seat']} ${classes[modifier]}`} />
							{label}
						</li>
					))}
				</ul>

				<p className={classes['selected-info']}>
					{hasNoSeats ? (
						'Nie wybrano jeszcze miejsc'
					) : (
						<>
							Wybrano miejsca: <strong>{sortedSelectedSeats.join(', ')}</strong>
						</>
					)}
				</p>

				<nav className={classes['seats-nav']}>
					<Link to={nextUrl}>
						<Button size='lg' className={classes.next} onClick={handleNextClick}>
							Przejdź do wyboru biletów
						</Button>
					</Link>
				</nav>
			</footer>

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
