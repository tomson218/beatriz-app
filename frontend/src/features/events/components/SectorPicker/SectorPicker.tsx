import Sector from '@/features/tickets/components/Sector/Sector';
import { SECTORS } from '@beatriz/shared/enums/sectors';
import classes from './SectorPicker.module.css';

interface SectorPickerProps {
	selectedSectors: string[];
	onChange: (sectors: string[]) => void;
}

/** Hall plan where clicking a sector toggles it; the selection is kept sorted. */
const SectorPicker = ({ selectedSectors, onChange }: SectorPickerProps) => {
	const isSectorSelected = (sector: string) => selectedSectors.includes(sector);

	const handleSelectSector = (sector: string) => {
		const updatedSectors = isSectorSelected(sector)
			? selectedSectors.filter(selectedSector => selectedSector !== sector)
			: [...selectedSectors, sector];

		onChange(updatedSectors.sort());
	};

	return (
		<section className={classes.container}>
			<figure className={classes['hall-container']}>
				<div className={classes['hall-grid']}>
					{SECTORS.map((sectorName, index) => (
						<Sector
							key={sectorName}
							sectorName={sectorName}
							isSelected={isSectorSelected(sectorName)}
							isDisabled={false}
							index={index}
							onClick={handleSelectSector}
						/>
					))}
					<div className={classes.hall}></div>
				</div>
			</figure>
		</section>
	);
};

export default SectorPicker;
