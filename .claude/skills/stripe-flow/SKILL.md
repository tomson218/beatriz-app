---
name: stripe-flow
description: Use when working on checkout, Stripe payments, the Stripe webhook, offline (bank transfer) orders, order statuses or the order expiry job, or when testing payments locally with the Stripe CLI.
---

# Payments: online (Stripe) and offline

Code: `backend/modules/payments/payments.service.ts` (core), `backend/modules/webhooks/webhooks.controller.ts`, `backend/modules/orders/orders.service.ts` + `orders.job.ts`, `backend/utils/checkout.ts`, `backend/utils/offlinePayment.ts`. Tests: `backend/tests/unit/modules/payments/`, `.../orders/`.

## Shared validation — `prepareCheckout(user, body)`

Used by both payment paths. Prices are **always computed on the server**; the client only sends which seats it wants.

1. `parseRequestedTickets(body.products)` validates the cart (`utils/checkout.ts`).
2. `assertSeatsAreFree` → 409 if a seat already has a ticket (`pending` tickets also block seats).
3. Loads events, `priceTickets(...)`.
4. Optional `body.discountCode` → `getUsableDiscountCode` (discountCodes service) and applies it.

## Online flow (Stripe Checkout)

```text
Frontend useCreateCheckoutSessionMutation → POST /api/v2/checkout-sessions { products, discountCode }
  createStripeCheckoutSession: prepareCheckout → save items to user.myCart (client cannot change it)
  → stripe.checkout.sessions.create({ line_items, success_url: CLIENT_URL/success, cancel_url: CLIENT_URL/cancel,
       metadata: { userId: JSON.stringify(id), discountCode: JSON.stringify(code|null) } })
  → returns session.url → browser redirects to Stripe
Stripe → POST /api/v2/webhooks/stripe (checkout.session.completed)
  listenWebhook: verifies signature with STRIPE_ENDPOINT_SECRET (needs raw body)
  → fulfillCheckoutSession: user from metadata → mark applied discount isUsed
     → read tickets ONLY from user.myCart (empty cart = already fulfilled → skip; makes retries safe)
     → OrderModel.create + TicketModel.insertMany → PDF + email → clear cart & myCart
Frontend /success or /cancel page
```

Rules:

-   The webhook route uses `express.raw(...)`, and `app.ts` skips `express.json` for `/api/v2/webhooks`. Don't add body parsing in front of it or signature checks break.
-   Webhook errors: only an email failure (`statusCode` 500) returns an error, so Stripe retries. Other errors are logged and Stripe gets 200.
-   Metadata values are JSON strings — `JSON.parse` them.
-   The Stripe client is a singleton in `payments.stripe.ts` (`STRIPE_SK`). Mock that module in tests.

## Offline flow (bank transfer)

```text
Frontend useCreateOfflineOrderMutation → POST /api/v2/orders { products, discountCode }
  createPendingOfflineOrder: prepareCheckout → Order { paymentMethod: 'offline', status: 'pending' }
  + Tickets with status 'pending' (reserve seats)
Admin (PendingOrders, useUpdateOrderStatusMutation) → PATCH /api/v2/orders/:id { status: 'paid' | 'rejected' }
  resolveOfflineOrder: only pending, not overdue (else 409/404)
     → 'paid': tickets 'active', discount used, cart cleared, PDF email (email failure is only logged, approval stays)
     → 'rejected': tickets deleted (seats freed)
orders.job.ts: on start + every 60 min → expireOverdueOfflineOrders: pending older than 48 h → 'expired', tickets deleted
```

-   Statuses: `shared/enums/orderStatuses.ts` (`pending | paid | rejected | expired`); methods: `shared/enums/paymentMethods.ts`.
-   Old orders without `status` count as `paid` (`findAllOrders`).
-   State changes use conditional updates (`{ _id, status: 'pending' }`) so the job and the admin can't both change the same order. Keep that pattern.
-   Deadline helpers: `getOfflinePaymentDeadline`, `getOverdueOrderDate` in `utils/offlinePayment.ts`.

## Test locally

`backend/.env.local` needs `STRIPE_SK=sk_test_...`, `STRIPE_ENDPOINT_SECRET` and `CLIENT_URL=http://localhost:5173` (success/cancel URLs; the README env list leaves it out).

```bash
stripe login
stripe listen --forward-to localhost:3000/api/v2/webhooks/stripe   # prints whsec_... → STRIPE_ENDPOINT_SECRET, restart backend
npm run dev:backend
npm run dev:frontend
```

Pay with test card `4242 4242 4242 4242`, any future date and CVC. `stripe trigger checkout.session.completed` sends an event without your metadata, so the handler skips it. To test fulfillment, use a real checkout from the UI.

Unit tests: `npm run --silent test:quiet -- backend/tests/unit/modules/payments backend/tests/unit/modules/orders`.
