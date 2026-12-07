import type { RefObject } from 'react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Label } from '@/shared/components/ui/Label/Label';
import classes from './TicketPricesFields.module.css';

interface TicketPricesFieldsProps {
	normalRef: RefObject<HTMLInputElement>;
	vipRef: RefObject<HTMLInputElement>;
	childRef: RefObject<HTMLInputElement>;
}

/** Price inputs for the three ticket types of a new event; the parent form reads them through the refs. */
const TicketPricesFields = ({ normalRef, vipRef, childRef }: TicketPricesFieldsProps) => (
	<>
		<h1 className={classes['prices-heading']}>Ceny biletów</h1>

		<section className={classes['tickets-prices']}>
			<article>
				<Label htmlFor='normal'>Normalny</Label>
				<Input type='number' id='normal' name='normal' ref={normalRef} required />
			</article>

			<article>
				<Label htmlFor='vip'>VIP</Label>
				<Input type='number' id='vip' name='vip' ref={vipRef} required />
			</article>

			<article>
				<Label htmlFor='child'>Dziecięcy</Label>
				<Input type='number' id='child' name='child' ref={childRef} required />
			</article>
		</section>
	</>
);

export default TicketPricesFields;
