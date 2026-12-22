import type { ReactNode } from 'react';
import classes from './SeatsSummary.module.css';

interface SeatsSummaryProps {
	/** Selected seat numbers, sorted. */
	seats: number[];
	/** Price of a normal ticket; undefined while the event is loading or could not be loaded. */
	normalPrice: number | undefined;
	/** The button that leads to the next step. */
	children: ReactNode;
}

const formatPrice = (price: number) => `${price.toFixed(2)} PLN`;

/** Bar pinned to the bottom of the screen: selected seats, their price and the next step. */
const SeatsSummary = ({ seats, normalPrice, children }: SeatsSummaryProps) => {
	const hasSeats = seats.length > 0;
	const hasPrice = normalPrice !== undefined;

	return (
		<footer className={classes.summary}>
			<div className={classes.details} aria-live='polite'>
				<p className={classes.seats}>
					{hasSeats ? (
						<>
							Wybrano miejsca: <strong>{seats.join(', ')}</strong>
						</>
					) : (
						'Nie wybrano jeszcze miejsc'
					)}
				</p>

				{hasPrice && !hasSeats && <p className={classes.price}>Bilet normalny: {formatPrice(normalPrice)}</p>}

				{hasPrice && hasSeats && (
					<p className={classes.price}>
						{seats.length} × {formatPrice(normalPrice)} ={' '}
						<strong className={classes.total}>{formatPrice(seats.length * normalPrice)}</strong>
					</p>
				)}

				{hasPrice && hasSeats && (
					<p className={classes.note}>Cena biletów normalnych. Rodzaj biletu wybierzesz w następnym kroku.</p>
				)}
			</div>

			<nav className={classes.action}>{children}</nav>
		</footer>
	);
};

export default SeatsSummary;
