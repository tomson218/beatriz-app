import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { fulfillCheckoutSession } from '../../../../modules/payments/payments.service.ts';
import { stripe } from '../../../../modules/payments/payments.stripe.ts';
import { listenWebhook } from '../../../../modules/webhooks/webhooks.controller.ts';
import { AppError } from '../../../../utils/appError.ts';

vi.mock('../../../../modules/payments/payments.service.ts', () => ({ fulfillCheckoutSession: vi.fn() }));
vi.mock('../../../../modules/payments/payments.stripe.ts', () => ({
	stripe: { webhooks: { constructEvent: vi.fn() } },
}));

const constructEvent = vi.mocked(stripe.webhooks.constructEvent);
const fulfill = vi.mocked(fulfillCheckoutSession);

const request = { headers: { 'stripe-signature': 'signature' }, body: Buffer.from('{}') } as unknown as Request;

const mockResponse = () => {
	const res = { status: vi.fn(), send: vi.fn() };
	res.status.mockReturnValue(res);

	return { res, response: res as unknown as Response };
};

const completedEvent = { type: 'checkout.session.completed', data: { object: { id: 'cs_1' } } };

describe('listenWebhook', () => {
	beforeEach(() => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		vi.spyOn(console, 'log').mockImplementation(() => {});
	});

	it('answers 400 when the signature is invalid', async () => {
		constructEvent.mockImplementation(() => {
			throw new Error('bad signature');
		});
		const { res, response } = mockResponse();
		const next = vi.fn() as NextFunction;

		await listenWebhook(request, response, next);
		const result = [res.status.mock.calls[0], res.send.mock.calls[0]];
		const expected = [[400], ['Webhook Error: bad signature']];

		expect(result).toEqual(expected);
	});

	it('passes a failed confirmation email to next, so Stripe retries the event', async () => {
		constructEvent.mockReturnValue(completedEvent as never);
		const emailError = new AppError('Problem with sending an email.', 500);
		fulfill.mockRejectedValue(emailError);
		const { res, response } = mockResponse();
		const next = vi.fn();

		await listenWebhook(request, response, next as NextFunction);
		const result = { nextCalls: next.mock.calls, sent: res.send.mock.calls.length };
		const expected = { nextCalls: [[emailError]], sent: 0 };

		expect(result).toEqual(expected);
	});

	it('logs any other error and still answers 200', async () => {
		constructEvent.mockReturnValue(completedEvent as never);
		fulfill.mockRejectedValue(new Error('database down'));
		const { res, response } = mockResponse();
		const next = vi.fn();

		await listenWebhook(request, response, next as NextFunction);
		const result = { nextCalls: next.mock.calls.length, sent: res.send.mock.calls.length };
		const expected = { nextCalls: 0, sent: 1 };

		expect(result).toEqual(expected);
	});

	it('fulfills a completed checkout session', async () => {
		constructEvent.mockReturnValue(completedEvent as never);
		fulfill.mockResolvedValue(undefined);
		const { response } = mockResponse();

		await listenWebhook(request, response, vi.fn() as NextFunction);
		const result = fulfill.mock.calls[0];
		const expected = [{ id: 'cs_1' }];

		expect(result).toEqual(expected);
	});
});
