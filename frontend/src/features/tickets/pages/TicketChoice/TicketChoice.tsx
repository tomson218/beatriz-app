import { useState, useEffect, useMemo, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import useGetEventByIdQuery from '@/features/events/api/queries/useGetEventByIdQuery';
import { Button } from '@/shared/components/ui/Button/Button';
import ErrorDialog from '@/shared/components/ErrorDialog/ErrorDialog';
import classes from './TicketChoice.module.css';
import Order from '@/features/orders/components/Order/Order';
import OrderContext, { type OrderContextType } from '@/features/orders/context/OrderContext';
import OrderWithOutSeats from '@/features/orders/components/OrderWithoutSeats/OrderWithoutSeats';
import TotalAmount from '@/features/orders/components/TotalAmount/TotalAmount';
import { getOrderTotal } from '@/features/orders/utils/orderTotal';
import type { BlockType } from '@beatriz/shared/tickets';
import { NO_SEAT } from '@/features/tickets/utils/seats';
import {
	buildSeatOrder,
	getInitialSeatPrices,
	getTicketTypeByPrice,
	parseSeatsParam,
	updateSeatPrice,
	type SeatPrices,
} from '@/features/tickets/utils/ticketChoice';

const TicketChoice = () => {
	const params = Object.fromEntries(new URLSearchParams(window.location.search));
	const { eventId, sector, seats } = params;
	const block = params.block as BlockType;

	const [isError, setIsError] = useState<boolean>(false);
	const [isOpen, setIsOpen] = useState<boolean>(false);

	const { order, setOrder, setTotalPrice } = useContext<OrderContextType>(OrderContext);

	const {
		data: eventDetails,
		isLoading: isEventDetailsLoading,
		error: eventDetailsError,
	} = useGetEventByIdQuery(eventId);

	const [ticketsPrice, setTicketsPrice] = useState<SeatPrices>({});

	const location = useLocation();
	const currentUrl = `${location.pathname}${location.search}`;

	const seatsArray = useMemo(() => parseSeatsParam(seats), [seats]);

	useEffect(() => {
		if (eventDetails) {
			setTicketsPrice(getInitialSeatPrices(eventDetails, seatsArray));
		}
	}, [eventDetails, seatsArray]);

	useEffect(() => {
		if (eventDetails) {
			// ticketsPrice is set by a separate effect, so it can still be empty on the first render.
			setOrder(buildSeatOrder(eventDetails, seatsArray, ticketsPrice, { eventId, sector, block }));
			// A rebuilt order has no discount any more, so the remembered discount code is no longer valid.
			sessionStorage.removeItem('code');
		}
	}, [eventDetails, ticketsPrice, seatsArray, eventId, sector]);

	useEffect(() => {
		// The cart holds every ticket, also without seats (`OrderWithoutSeats` fills it), so its sum is the total.
		setTotalPrice(getOrderTotal(order));
	}, [order, setTotalPrice]);

	/** `Order` passes the price of the chosen ticket type (a number), not a change event. */
	const handleChangePrice = (price: number, seat: string) => {
		const ticketType = getTicketTypeByPrice(eventDetails?.prices ?? {}, price);

		setTicketsPrice(prevPrices => ({ ...prevPrices, [seat]: price }));
		setOrder(prevOrder => updateSeatPrice(prevOrder, seat, price, ticketType));
	};

	if (isEventDetailsLoading) {
		return <p>Ładowanie...</p>;
	}

	const hasNoEventDetails = !eventDetails;
	const hasNoEventPrices = !eventDetails?.prices;
	const isEventDetailsMissing = hasNoEventDetails || hasNoEventPrices;
	const isEventDetailsUnavailable = eventDetailsError || isEventDetailsMissing;

	if (isEventDetailsUnavailable) {
		return <p>Nie udało się załadować szczegółów wydarzenia.</p>;
	}

	const isSeatedOrder = seats !== undefined;
	const isOrderWithoutSeats = seats === undefined;
	const canGoToSummary = !isError;

	return (
		<main>
			<h2 className={classes['page-title']}>Wybór typu biletów</h2>
			<section className={classes['grid-container']}>
				{isSeatedOrder &&
					order.map(orderItem => (
						<Order
							key={`${orderItem.seating || NO_SEAT}-${orderItem.price}`}
							ticket={{
								eventId: orderItem.eventId,
								sector: orderItem.sector,
								seat: orderItem.seating,
								block: orderItem.block,
							}}
							eventDetails={eventDetails}
							onChangePrice={price => handleChangePrice(price, orderItem.seating || NO_SEAT)}
							price={orderItem?.price}
							type={orderItem?.type}
							isChoice
						/>
					))}
			</section>

			{isOrderWithoutSeats && (
				<OrderWithOutSeats
					eventDetails={eventDetails}
					block={block}
					sector={sector}
					onChangeIsError={setIsError}
				/>
			)}

			<TotalAmount />

			<footer className={classes.buttons}>
				<Link to={canGoToSummary ? `/summary?eventId=${eventId}` : currentUrl}>
					<Button
						size='lg'
						onClick={() => {
							if (isError) {
								setIsOpen(true);
							}
						}}>
						Przejdź do podsumowania
					</Button>
				</Link>
			</footer>
			<ErrorDialog
				isOpen={isOpen}
				onOpenChange={setIsOpen}
				title='Błąd!'
				description='Łączna liczba wybranych biletów ma być równa sumie liczby typów biletów.'
			/>
		</main>
	);
};

export default TicketChoice;
