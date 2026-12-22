import { Button } from '@/shared/components/ui/Button/Button';
import classes from './RouteError.module.css';

/** Shown instead of the whole page when a route throws while rendering. */
const RouteError = () => (
	<main className={classes.page} role='alert'>
		<h1 className={classes.title}>Coś poszło nie tak</h1>
		<p className={classes.text}>Nie udało się wyświetlić tej strony. Odśwież ją lub wróć do listy wydarzeń.</p>
		<div className={classes.actions}>
			<Button size='lg' onClick={() => window.location.reload()}>
				Odśwież stronę
			</Button>
			<Button size='lg' variant='outline' asChild>
				<a href='/home'>Wróć do wydarzeń</a>
			</Button>
		</div>
	</main>
);

export default RouteError;
