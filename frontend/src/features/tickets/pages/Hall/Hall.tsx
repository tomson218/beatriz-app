import { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import { Button } from '@/shared/components/ui/Button/Button';
import ErrorDialog from '@/shared/components/ErrorDialog/ErrorDialog';
import Sector from '@/features/tickets/components/Sector/Sector';
import { SECTORS } from '@beatriz/shared/enums/sectors';
import { isSectorAvailable, buildBlocksUrl } from '@/features/tickets/utils/sector';
import classes from './Hall.module.css';

const LEGEND = [
	{ modifier: 'available', label: 'Dostępny' },
	{ modifier: 'selected', label: 'Wybrany' },
	{ modifier: 'disabled', label: 'Niedostępny' },
] as const;

/** Hall plan: pick a sector, then go on to its zones. The chosen sector lives in the URL (`?sector=`). */
const Hall = () => {
	const location = useLocation();
	const [searchParams, setSearchParams] = useSearchParams();
	const eventId = searchParams.get('eventId') ?? '';
	const selectedSector = searchParams.get('sector') ?? '';

	const { data: eventDetails, isLoading: isEventLoading } = useGetEventByIdQuery(eventId);
	const availableSectors = eventDetails?.sectors ?? [];

	const [isDialogOpen, setIsDialogOpen] = useState(false);

	const handleSelectSector = (sector: string) => {
		if (!isSectorAvailable(sector, availableSectors)) return;

		setSearchParams({ eventId, sector }, { replace: true });
	};

	const handleNextClick = () => {
		if (!selectedSector) setIsDialogOpen(true);
	};

	if (isEventLoading) {
		return <p>Ładowanie danych...</p>;
	}

	const nextUrl = buildBlocksUrl(eventId, selectedSector) || `${location.pathname}${location.search}`;

	return (
		<main>
			<h1 className={classes.title}>Wybierz odpowiedni sektor hali</h1>
			<section className={classes.container}>
				<figure className={classes['hall-container']}>
					<div className={classes['hall-grid']}>
						{SECTORS.map((sectorName, index) => (
							<Sector
								key={sectorName}
								sectorName={sectorName}
								isSelected={selectedSector === sectorName}
								isDisabled={!isSectorAvailable(sectorName, availableSectors)}
								index={index}
								onClick={handleSelectSector}
							/>
						))}

						<div className={classes.hall}></div>
					</div>
				</figure>
			</section>

			<footer className={classes['hall-footer']}>
				<ul className={classes.legend} aria-label='Legenda'>
					{LEGEND.map(({ modifier, label }) => (
						<li key={modifier} className={classes['legend-item']}>
							<span className={`${classes['legend-dot']} ${classes[`legend-dot--${modifier}`]}`} />
							{label}
						</li>
					))}
				</ul>

				<p className={classes['selected-info']}>
					{selectedSector ? (
						<>
							Wybrany sektor: <strong>{selectedSector}</strong>
						</>
					) : (
						'Nie wybrano jeszcze sektora'
					)}
				</p>

				<nav className={classes['hall-nav']}>
					<Link to={nextUrl}>
						<Button className={classes['hall-button']} size='lg' onClick={handleNextClick}>
							Wybierz strefę
						</Button>
					</Link>
				</nav>
			</footer>

			<ErrorDialog
				isOpen={isDialogOpen}
				onOpenChange={setIsDialogOpen}
				title='Brak wybranego sektora hali!!!'
				description='Żeby przejść dalej, musisz najpierw wybrać sektor hali.'
			/>
		</main>
	);
};

export default Hall;
