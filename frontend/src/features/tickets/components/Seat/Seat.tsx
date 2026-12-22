import { Check } from 'lucide-react';
import classes from './Seat.module.css';

interface SeatProps {
	isOccupied: boolean;
	isSelected: boolean;
	seatNumber: number;
	onAddSeats: (seatNumber: number) => void;
}

const Seat = ({ isOccupied, isSelected, seatNumber, onAddSeats }: SeatProps) => {
	const cssClasses = `${classes.seat} ${isOccupied ? classes.occupied : ''} ${isSelected ? classes.selected : ''}`;

	return (
		<button
			type='button'
			className={cssClasses}
			disabled={isOccupied}
			aria-pressed={isSelected}
			aria-label={`Miejsce ${seatNumber}${isOccupied ? ' (zajęte)' : ''}`}
			onClick={() => onAddSeats(seatNumber)}>
			{seatNumber}
			{isSelected && <Check className={classes.check} aria-hidden='true' />}
		</button>
	);
};

export default Seat;
