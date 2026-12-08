import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import { Button } from '@/shared/components/ui/Button/Button';
import ErrorDialog from '@/shared/components/ErrorDialog/ErrorDialog';
import Block from '@/features/tickets/components/Block/Block';
import { getBlockLabel } from '@/features/tickets/utils/blockLabels';
import { BLOCK_TYPES } from '@beatriz/shared/enums/blockTypes';
import type { BlockType } from '@beatriz/shared/tickets';
import classes from './Blocks.module.css';

/** Zone choice for the selected sector. The chosen zone lives in the URL (`?block=`). */
const Blocks = () => {
	const navigate = useNavigate();
	const [searchParams, setSearchParams] = useSearchParams();
	const eventId = searchParams.get('eventId') ?? '';
	const sector = searchParams.get('sector') ?? '';
	const selectedBlock = (searchParams.get('block') ?? '') as BlockType | '';

	const { data: eventDetails, isLoading: isEventDetailsLoading } = useGetEventByIdQuery(eventId);
	const [isDialogOpen, setIsDialogOpen] = useState(false);

	if (isEventDetailsLoading) return <div>Ładowanie...</div>;

	const isSeatRequired = Boolean(eventDetails?.seatRequired);

	const handleSelectBlock = (block: BlockType) => {
		setSearchParams({ eventId, sector, block }, { replace: true });
	};

	const handleNextClick = () => {
		if (!selectedBlock) {
			setIsDialogOpen(true);
			return;
		}

		const nextPage = isSeatRequired ? '/seats' : '/ticket-choice';
		navigate(`${nextPage}?eventId=${eventId}&sector=${sector}&block=${selectedBlock}`);
	};

	return (
		<main>
			<h1 className={classes.heading}>Wybierz strefę</h1>

			<section className={classes.blocks}>
				{BLOCK_TYPES.map(block => (
					<Block
						key={block}
						block={block}
						onSelect={handleSelectBlock}
						isSelected={selectedBlock === block}
						isDimmed={Boolean(selectedBlock) && selectedBlock !== block}
					/>
				))}
			</section>

			<footer className={classes.footer}>
				<p className={classes['selected-info']}>
					{selectedBlock ? (
						<>
							Wybrano: <strong>{getBlockLabel(selectedBlock)}</strong>
						</>
					) : (
						'Nie wybrano jeszcze strefy'
					)}
				</p>

				<Button size='lg' onClick={handleNextClick} className={classes.link}>
					{isSeatRequired ? 'Wybierz konkretne miejsce' : 'Przejdź do wyboru biletów'}
				</Button>
			</footer>

			<ErrorDialog
				isOpen={isDialogOpen}
				onOpenChange={setIsDialogOpen}
				title='Brak wybranej strefy!!!'
				description='Żeby przejść dalej, musisz najpierw wybrać daną strefę.'
			/>
		</main>
	);
};

export default Blocks;
