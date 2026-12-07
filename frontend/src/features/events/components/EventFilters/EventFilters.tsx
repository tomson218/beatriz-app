import type { ChangeEvent, Dispatch, SetStateAction } from 'react';
import { Input } from '@/shared/components/ui/Input/Input';
import { Label } from '@/shared/components/ui/Label/Label';
import type { EventFilter, EventType } from '@beatriz/shared/events';
import { EVENT_TYPE_OPTIONS } from '@beatriz/shared/constants/eventTypes';
import classes from './EventFilters.module.css';

interface EventFiltersProps {
	filter: EventFilter;
	onFilterChange: Dispatch<SetStateAction<EventFilter>>;
}

/** Adds `value` to `list` when checked, removes it otherwise. */
const toggleValue = <T,>(list: T[], value: T, checked: boolean): T[] =>
	checked ? [...list, value] : list.filter(item => item !== value);

const EventFilters = ({ filter, onFilterChange }: EventFiltersProps) => {
	const handleFilterChange = (e: ChangeEvent<HTMLInputElement>) => {
		const { name, value } = e.target;
		const isPriceField = name === 'minPrice' || name === 'maxPrice';

		onFilterChange(prevFilter => ({
			...prevFilter,
			[name]: isPriceField ? parseInt(value, 10) : value,
		}));
	};

	const handleCategoryChange = (e: ChangeEvent<HTMLInputElement>) => {
		const { checked } = e.target;
		const value = e.target.value as EventType;

		onFilterChange(prevFilter => ({ ...prevFilter, type: toggleValue(prevFilter.type, value, checked) }));
	};

	const handleSeatRequiredChange = (e: ChangeEvent<HTMLInputElement>) => {
		const { value, checked } = e.target;
		const seatRequiredValue = value === 'true';

		onFilterChange(prevFilter => ({
			...prevFilter,
			seatRequired: toggleValue(prevFilter.seatRequired, seatRequiredValue, checked),
		}));
	};

	return (
		<aside className={classes['filter-container']}>
			<h3 className={classes['heading-filter']}>Filtrowanie</h3>

			<fieldset className={classes['filter-group']}>
				<legend className={classes['filter-label']}>Kategoria wydarzenia</legend>
				<section className={classes['filter-checkbox-group']}>
					{EVENT_TYPE_OPTIONS.map(({ value, label }) => (
						<Label key={value} className={classes['filter-option']}>
							<Input
								type='checkbox'
								name='type'
								value={value}
								className={classes['filter-checkbox']}
								checked={filter.type.includes(value)}
								onChange={handleCategoryChange}
							/>
							{label}
						</Label>
					))}
				</section>
			</fieldset>

			<fieldset className={classes['filter-group']}>
				<Label htmlFor='star'>Gwiazda wydarzenia</Label>
				<Input
					type='text'
					name='star'
					value={filter.star}
					onChange={handleFilterChange}
					placeholder='Wprowadź gwiazdę'
				/>
			</fieldset>

			<fieldset className={classes['filter-group']}>
				<Label htmlFor='minPrice'>
					Minimalna cena dla biletu normalnego{' '}
					<span className={classes['filter-value']}>{filter.minPrice} PLN</span>
				</Label>
				<Input
					type='range'
					className={classes['filter-range']}
					name='minPrice'
					value={filter.minPrice}
					onChange={handleFilterChange}
					min='0'
					max='1000'
				/>
			</fieldset>

			<fieldset className={classes['filter-group']}>
				<Label htmlFor='maxPrice'>
					Maksymalna cena dla biletu normalnego{' '}
					<span className={classes['filter-value']}>{filter.maxPrice} PLN</span>
				</Label>
				<Input
					type='range'
					className={classes['filter-range']}
					name='maxPrice'
					value={filter.maxPrice}
					onChange={handleFilterChange}
					min='0'
					max='1000'
				/>
			</fieldset>

			<fieldset className={classes['filter-group']}>
				<legend className={classes['filter-label']}>Wymagane miejsce numerowane</legend>
				<section className={classes['filter-checkbox-row']}>
					<Label className={classes['filter-option']}>
						<Input
							type='checkbox'
							name='seatRequired'
							value='true'
							className={classes['filter-checkbox']}
							checked={filter.seatRequired.includes(true)}
							onChange={handleSeatRequiredChange}
						/>
						Tak
					</Label>
					<Label className={classes['filter-option']}>
						<Input
							type='checkbox'
							name='seatRequired'
							value='false'
							className={classes['filter-checkbox']}
							checked={filter.seatRequired.includes(false)}
							onChange={handleSeatRequiredChange}
						/>
						Nie
					</Label>
				</section>
			</fieldset>
		</aside>
	);
};

export default EventFilters;
