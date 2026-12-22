# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary: ticket buyers, phone first.** Polish-speaking people who want to find an event, choose their seats and pay, mostly on a phone.

**Secondary: workers and admins.** Staff who add events and approve or reject pending offline payments in the admin panel.

**Project audience: recruiters and developers.** They try the app and read the code to judge the work. They see the same interface as buyers; the app has no separate surface for them.

## Product Purpose

Beatriz App is an event ticket booking app: browse events, pick a place in the hall, pay online or by bank transfer, and receive PDF tickets by email.

It is a portfolio project. Success means that someone trying it can complete a booking as they would in a real ticket shop, and comes away convinced by the quality of the work.

## Positioning

One app covers the whole path from finding an event to holding a ticket, including choosing a specific seat on a live map, paying offline within a 48-hour window, and discussing the event on its own forum.

## Operating Context

- **Purchase, numbered seats:** hall sector → zone (block) → seats → ticket types → summary → payment.
- **Purchase, no numbered seats:** a ticket counter split by ticket type replaces seat selection.
- **Online payment:** the buyer leaves for Stripe Checkout and returns to a success or cancel page.
- **Offline payment:** the order waits 48 hours with a countdown and expires if unpaid. Staff confirm or reject the payment.
- **After payment:** PDF tickets arrive by email; tickets in the app show a QR code.
- **Around the purchase:** favourites, event forum, "My tickets", order history, profile, FAQ page, and a Dialogflow chat widget on every page.

## Capabilities and Constraints

- Event types: concert, theatre, opera, musical, festival, other.
- Ticket types: normal, child, VIP, each with its own price.
- Order statuses: pending, paid, rejected, expired.
- Seat states: free, selected, taken. Their current colours are not a fixed commitment.
- Roles: user, worker, admin.
- The purchase step order must not change.
- Purchase pages keep their selection in the URL, which is the single source of truth.
- Existing React + Vite codebase with CSS Modules, Tailwind and shadcn/ui. Generated components in `src/shared/components/ui/` are not edited by hand.

## Brand Commitments

- The name "Beatriz App" stays.
- All interface text is in Polish. No other language is planned.

## Evidence on Hand

- FAQ questions and answers: `shared/constants/faq.ts`.
- Screenshots of the current app: `screenshots/`.
- There are no confirmed customers, testimonials, sales figures, press or partner venues. Do not invent any.

## Product Principles

1. **The phone comes first.** Every step, including the hall and seat map, must be comfortable to complete on a small touch screen.
2. **It behaves like a real shop.** Being a portfolio project is no excuse for dead ends, placeholders or invented claims.
3. **Buyers always know where they stand.** The chosen seats, the price, the order status and any time limit stay clear.
4. **Buyers before staff.** When needs compete, the purchase path wins over the admin panel.

## Accessibility & Inclusion

No formal standard has been chosen; this is an open decision. The app already respects the reduced-motion setting.
