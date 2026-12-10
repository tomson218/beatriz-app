import { Input } from '@/shared/components/ui/Input/Input';
import { Label } from '@/shared/components/ui/Label/Label';
import classes from './TicketPricesFields.module.css';

/** Price inputs for the three ticket types of a new event; the parent form reads them by `name`. */
const TicketPricesFields = () => (
	<>
		<h1 className={classes['prices-heading']}>Ceny biletów</h1>

		<section className={classes['tickets-prices']}>
			<article>
				<Label htmlFor='normal'>Normalny</Label>
				<Input type='number' id='normal' name='normal' required />
			</article>

			<article>
				<Label htmlFor='vip'>VIP</Label>
				<Input type='number' id='vip' name='vip' required />
			</article>

			<article>
				<Label htmlFor='child'>Dziecięcy</Label>
				<Input type='number' id='child' name='child' required />
			</article>
		</section>
	</>
);

export default TicketPricesFields;
