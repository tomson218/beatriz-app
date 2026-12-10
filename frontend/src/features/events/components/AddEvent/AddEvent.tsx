import useAddNewEventMutation from '@/features/events/api/mutations/useAddNewEventMutation';
import { useState, type FormEvent } from 'react';
import classes from './AddEvent.module.css';
import { Button } from '@/shared/components/ui/Button/Button';
import { Input } from '@/shared/components/ui/Input/Input';
import { Label } from '@/shared/components/ui/Label/Label';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/shared/components/ui/Select/Select';
import SectorPicker from '@/features/events/components/SectorPicker/SectorPicker';
import TicketPricesFields from '@/features/events/components/TicketPricesFields/TicketPricesFields';
import { EVENT_TYPE_OPTIONS } from '@beatriz/shared/constants/eventTypes';
import type { EventType } from '@beatriz/shared/events';
import type { SectorName } from '@beatriz/shared/tickets';

/** Admin form for a new event; sent as multipart form data (with the image). */
const AddEvent = () => {
	const { mutate: addEvent } = useAddNewEventMutation();

	const [selectedSectors, setSelectedSectors] = useState<SectorName[]>([]);
	const [selectedType, setSelectedType] = useState<EventType>('concert');

	const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
		e.preventDefault();

		// Inputs are read by their `name`; the values the native form cannot hold are set here.
		const formData = new FormData(e.currentTarget);
		formData.set('seatRequired', String(formData.has('seatRequired')));
		formData.set('sectors', selectedSectors.join(',')); // the backend expects "A,B,C"
		formData.set('type', selectedType);

		addEvent(formData);
	};

	return (
		<>
			<h1 className={classes.heading}>Dodawanie nowego wydarzenia</h1>
			<form className={`${classes.form} ${classes['form-container']}`} onSubmit={handleSubmit}>
				<fieldset className={classes['grid-container']}>
					<section className={classes['input-group']}>
						<article>
							<Label htmlFor='description'>Opis</Label>

							<textarea id='description' name='description' className={classes.input} required></textarea>
						</article>

						<article>
							<Label htmlFor='date'>Data</Label>
							<Input type='datetime-local' id='date' name='date' required />
						</article>
					</section>

					<section className={classes['input-group']}>
						<article className={classes.block}>
							<Label htmlFor='stars'>Gwiazdy</Label>
							<Input type='text' id='stars' name='star' required />
						</article>

						<article className={classes.block}>
							<Label htmlFor='name'>Nazwa</Label>
							<Input type='text' id='name' name='name' required />
						</article>
					</section>

					<section className={classes['input-group']}>
						<article className={classes.block}>
							<Label htmlFor='type'>Typ</Label>
							<Select value={selectedType} onValueChange={value => setSelectedType(value as EventType)}>
								<SelectTrigger id='type'>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{EVENT_TYPE_OPTIONS.map(({ value, label }) => (
										<SelectItem key={value} value={value}>
											{label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</article>

						<article className={classes.block}>
							<Label htmlFor='image'>Zdjęcie</Label>
							<Input type='file' id='image' name='image' required />
						</article>
					</section>

					<p className={classes['image-section']}>Wybierz sektory</p>

					<SectorPicker selectedSectors={selectedSectors} onChange={setSelectedSectors} />

					<aside className={classes.block}>
						<Label htmlFor='seatRequired'>Miejsce siedzące wymagane:</Label>
						<Input type='checkbox' id='seatRequired' name='seatRequired' />
					</aside>

					<TicketPricesFields />
				</fieldset>

				<footer className={classes['submit-button-container']}>
					<Button>Dodaj</Button>
				</footer>
			</form>
		</>
	);
};

export default AddEvent;
