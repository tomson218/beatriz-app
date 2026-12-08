import type { SectorName } from '@beatriz/shared/tickets';
import classes from './Sector.module.css';

interface SectorProps {
	sectorName: SectorName;
	isSelected: boolean;
	isDisabled: boolean;
	index: number;
	onClick: (sectorName: SectorName) => void;
}

const Sector = ({ sectorName, isSelected, isDisabled, index, onClick }: SectorProps) => {
	const cssClasses = `
	  ${classes.sector}
	  ${classes[`sector-${index + 1}`]} 
	  ${isSelected ? classes.selected : ''} 
	  ${isDisabled ? classes.disabled : ''}
	`;

	return (
		<div className={cssClasses} onClick={() => onClick(sectorName)} id={`sector-${index + 1}`} key={sectorName}>
			{sectorName}
		</div>
	);
};

export default Sector;
