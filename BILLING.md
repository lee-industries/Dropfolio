# Collector’s Club billing

Rookie is free. Bronze uses Stripe product `prod_VtKNGS57Ckamdd`, recurring price `price_1UsueKFbWecGDNdYVOEWpPhR` ($7.99 USD/month at setup). UI prices are read from Stripe. There is no charge to create a Rookie account.

## One-time product shipping

Singles, collections, and the monthly drop use the existing Stripe **Flat Rate** shipping rate (`shr_1Ut8tZFbWecGDNdYyvPK63RM`, $5.00 USD at setup). Checkout collects a US shipping address and adds the rate to the product price. This also applies to separate product purchases made by Bronze members; recurring Bronze subscription checkout continues to include shipping without an added fee.

The default rate ID is in `src/content/checkout-settings.json`. `STRIPE_PRODUCT_SHIPPING_RATE_ID` can override it, including when using a separate test-mode rate with test keys. The rate must be active and match the product currency; otherwise checkout stops before creating a session. Secrets remain in environment variables.

Monthly offers retain their capped Payment Links and one-purchase limits. Available links must include exactly the configured shipping rate before the site offers them for purchase. The local admin monthly-offer flow adds that rate to new links and updates shipping on reused links without reactivating them or resetting their purchase limits. Changing the configured rate also requires updating existing Payment Links in Stripe.

## Customer flow

Onboarding collects the profile and two favorite teams, then offers Rookie or Bronze. Saving completes the profile; choosing Bronze opens `/membership`, which displays the recurring price and requires a separate Subscribe action. Abandoning or canceling payment leaves the account Rookie. Existing users can upgrade from Settings → Upgrade to Bronze.

Checkout uses the signed-in Clerk user, a server-selected price, and a Stripe customer linked by Clerk user ID. It collects a US shipping address without adding a shipping fee. Customer IDs, prices, or membership statuses are never accepted from form fields. Pending checkout sessions are reused and creation uses Stripe idempotency keys. Existing active subscriptions cannot be purchased again; delinquent/incomplete subscriptions are directed to billing management.

`/membership/success` verifies session ownership, customer ownership, payment completion, and the current Stripe subscription. Merely visiting a success URL never grants membership. The confirmation can be retried while payment is pending. Signed webhooks and the membership/settings pages reconcile the current Stripe subscriptions, so a missed return redirect does not prevent activation.

## Data ownership

Stripe owns customers, subscriptions, payments, invoices, and shipping addresses. Clerk private metadata holds:

- `stripe_customer_id`
- `stripe_subscription_id`
- `stripe_subscription_status`
- `membership_tier` (`rookie` or `bronze`)
- `onboarding_plan` (chosen intent only; never grants access)

Public metadata still holds only the custom team preferences `primary_team` and `secondary_team`. Profile details, token counts, and preferences are preserved during billing updates. Membership display is Bronze only for the owned configured subscription in `active` status. Failed/past-due/unpaid/incomplete/paused/canceled subscriptions resolve to Rookie; cancellation scheduled at period end remains active until Stripe ends the subscription. Shipment creation, stock reservation, and received-drop counts are not automated by billing.

## Production configuration

Created and configured in live Stripe:

- Webhook: `we_1UsxHVFbWecGDNdYT4ivTolb`
- URL: `https://www.dropfolio.cards/api/stripe/webhook` (canonical domain; apex redirects)
- Billing portal: `bpc_1UsxHWFbWecGDNdYKT9zA6kv` (payment updates, invoice history, cancellation at period end)

`STRIPE_BRONZE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, and `STRIPE_BILLING_PORTAL_CONFIG_ID` are saved in ignored `.env.local` and Vercel Production. Secret values are not in this document or source control. `STRIPE_SECRET_KEY` must use the same live account. Deploy the new code before using the flow: the current deployment has no webhook handler yet. No deployment or customer purchase was performed during implementation.

Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`. The handler verifies the raw body using Stripe’s SDK and returns a failure response if reconciliation fails, allowing retries. Duplicate or out-of-order events trigger a fresh Stripe lookup instead of directly applying the event’s older subscription state. Account pages also reconcile current status.

Billing and confirmation routes remain available during `COMING_SOON=true`; membership and billing actions require a signed-in, onboarded user. The webhook is public and signature-protected. Local admin and inventory tooling remain excluded from deployment.

## Verification

Unit tests use mocked Stripe/Clerk clients and cover account ownership, price matching, pending/failed/canceled status, repeated checkout, customer association, forged success URLs, signature verification, and launch routing. The desktop promotions were checked in Chrome for equal heights; mobile retains stacked cards. Type checking and production build pass. No real customer account or paid subscription was created. Before accepting customers, deploy and complete a test-mode end-to-end subscription, webhook, and cancellation check using a test price/key and a separate webhook signing secret; do not use test cards with live keys.

## Contact and account-menu cleanup

The footer and `/contact` use `info@dropfolio.cards` for general inquiries. Order, account, and payment-help links use `support@dropfolio.cards`. Contact is also available during coming-soon mode.

Clerk’s user-button menu has a Manage billing action. It submits a same-origin POST to `/api/billing/portal`, which checks the signed-in, onboarded user and creates a fresh Stripe portal session for that user’s customer. The Dropfolio profile tab in the popup and dedicated account profile also include the billing form. No static customer-specific portal URL is exposed.

Stripe’s public support email and URL were empty at the release check. Updating the account owner’s business profile through the Connect Accounts API was rejected by Stripe; use Dashboard → Settings → Business → Public details to set customer support email to `support@dropfolio.cards` and support URL to `https://www.dropfolio.cards/contact`. Website mail links are already configured independently of those Stripe account settings.

The owner reported successful checkout during UAT. Cancellation has not yet been exercised end to end; the configured portal allows cancellation at the end of the paid period. Live Stripe charges and payouts are enabled, the webhook endpoint is enabled, and the production launch gate was off at inspection. No paid subscription or customer cancellation was created by the assistant.

## Terms, team confirmation, and cancellation

Current terms: `/collectors-club/terms`, version `2027-01-v2`. Sign-up uses Clerk directly without terms or plan selection. Terms acceptance happens in authenticated onboarding. During coming-soon mode, onboarding ends at profile review with terms acceptance and saves Rookie intent; Bronze selection returns when coming-soon mode is off. Authenticated onboarding independently requires current acceptance and saves its version/time in `club_terms_signup`. Bronze checkout also requires current acceptance and a valid team pair, enforced server-side. Session/subscription metadata retain the terms version, selected teams, and enrollment fingerprint; Clerk retains checkout consent and the session reference. Previous acceptance records are preserved. The earlier v1 text remains in Git history and must be considered when reviewing a request from someone who accepted it.

The `/membership` review screen lets Rookie users confirm or change their two different NFL/NBA teams once before upgrading. The choice locks after successful payment, not when checkout is abandoned. The confirmed pair stays in the existing public preferences, with `bronze_teams_locked` and `bronze_team_selection` privately. Existing legacy Bronze users retain their saved teams. Prelaunch editing respects the lock.

Bandwagon-token UI and initialization are removed. Historical metadata is retained and ignored.

Cancellation is handled in Stripe’s customer portal and stops future renewals at period end. The webhook only reconciles membership status. It does not refund payments, cancel shipments, write fulfillment flags, or end a subscription immediately. Refunds and shipment decisions are manual, based on whether that month’s drop has shipped. The previous automatic seven-day cancellation/refund implementation has been removed. Any flags or refunds created while it was active would need manual review; no historical financial or fulfillment records are erased by this update.

The one-week preparation interval is an internal operating target, not a customer-facing deadline or refund entitlement. Shipped cards are nonrefundable, subject to applicable mandatory remedies; customers are directed to support for unshipped drops and order issues. Before packing, review subscription status and fulfillment records and decide whether to ship or refund.

Tests cover consent, team validity, locked-team resubscription, customer ownership, subscription states, and cancellation status reconciliation. No live customer cancellation or refund was performed during this change. Terms reflect owner-provided policies; legal review remains recommended.
