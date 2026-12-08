import type { NextFunction, Request, Response } from 'express';
import type Stripe from 'stripe';
import { fulfillCheckoutSession } from '../payments/payments.service.ts';
import { stripe } from '../payments/payments.stripe.ts';
import { AppError } from '../../utils/appError.ts';

/** Odbiera zdarzenia Stripe: weryfikuje podpis (wymaga surowego body) i przekazuje opłacone sesje do realizacji. */
export const listenWebhook = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
	const signature = request.headers['stripe-signature'] as string;
	const endpointSecret = process.env.STRIPE_ENDPOINT_SECRET as string;

	let event: Stripe.Event;

	try {
		event = stripe.webhooks.constructEvent(request.body, signature, endpointSecret);
	} catch (error) {
		response.status(400).send(`Webhook Error: ${(error as Error).message}`);
		return;
	}

	if (event.type === 'checkout.session.completed') {
		try {
			await fulfillCheckoutSession(event.data.object);
		} catch (error) {
			// Only a failed confirmation email is answered with an error, so that Stripe retries the event.
			const isEmailError = error instanceof AppError && error.statusCode === 500;

			if (isEmailError) {
				next(error);
				return;
			}

			console.error('Error handling checkout.session.completed:', error);
		}
	} else {
		console.log(`Unhandled event type ${event.type}`);
	}

	response.send();
};
