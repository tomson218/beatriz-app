import { Button } from '@/shared/components/ui/Button/Button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/shared/components/ui/Dialog/Dialog';

interface ErrorDialogProps {
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
	title: string;
	description: string;
}

/** Red alert dialog with a single "OK" button that closes it. */
const ErrorDialog = ({ isOpen, onOpenChange, title, description }: ErrorDialogProps) => (
	<Dialog open={isOpen} onOpenChange={onOpenChange}>
		<DialogContent className='sm:max-w-md border-red-700 bg-red-600 text-white'>
			<DialogHeader>
				<DialogTitle className='text-white'>{title}</DialogTitle>
				<DialogDescription className='text-red-50'>{description}</DialogDescription>
			</DialogHeader>
			<DialogFooter>
				<Button
					type='button'
					variant='outline'
					className='border-white bg-white text-red-700 hover:bg-red-50'
					onClick={() => onOpenChange(false)}>
					OK
				</Button>
			</DialogFooter>
		</DialogContent>
	</Dialog>
);

export default ErrorDialog;
