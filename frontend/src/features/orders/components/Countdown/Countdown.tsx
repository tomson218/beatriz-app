import { useEffect, useState } from 'react';
import { formatRemainingTime, HOUR, SECOND } from '@/features/orders/utils/remainingTime';
import classes from './Countdown.module.css';

interface CountdownProps {
	expiresAt: string | Date;
}

/** Live countdown to `expiresAt`, updated every second; red in the last hour. */
const Countdown = ({ expiresAt }: CountdownProps) => {
	const [now, setNow] = useState<number>(() => Date.now());

	useEffect(() => {
		const intervalId = setInterval(() => setNow(Date.now()), SECOND);
		return () => clearInterval(intervalId);
	}, []);

	const remaining = new Date(expiresAt).getTime() - now;

	if (remaining <= 0) {
		return <span className={classes['countdown-expired']}>Termin minął</span>;
	}

	return (
		<span className={remaining < HOUR ? classes['countdown-urgent'] : classes.countdown}>
			zostało {formatRemainingTime(remaining)}
		</span>
	);
};

export default Countdown;
