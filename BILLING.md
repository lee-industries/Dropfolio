# Collector’s Club billing

Rookie is free. Bronze uses Stripe product `prod_VtKNGS57Ckamdd`, recurring price `price_1UsueKFbWecGDNdYVOEWpPhR` ($7.99 USD/month at setup). UI prices are read from Stripe. There is no charge to create a Rookie account.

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

## Terms, team confirmation, and seven-day cancellation policy

Collector’s Club terms are at `/collectors-club/terms`, version `2027-01-v1`. Sign-up presents an unchecked terms checkbox before the Clerk widget becomes interactive; verification/OAuth callback subroutes remain available so Clerk can finish authentication. Authenticated onboarding independently requires acceptance and records `club_terms_signup` with version and time. No membership is granted by acceptance alone.

Every new Bronze checkout requires two distinct NFL/NBA team IDs, explicit acceptance, and the current version on the server. `/membership` provides a searchable team-and-terms review before Stripe. Selected teams, terms version, and enrollment fingerprint are copied into Checkout Session and subscription metadata. `club_terms_checkout` records the Checkout Session reference and acceptance time in Clerk private metadata. Old open app checkout sessions are expired when a customer submits a different enrollment; a matching session is reused.

Successful first subscription payment locks the one-time team selection, writes the confirmed pair to the existing public team preferences, and saves `bronze_teams_locked` plus `bronze_team_selection` privately. Abandoned checkout does not consume the choice. Former Bronze subscribers cannot change that saved selection on resubscription. Existing legacy Bronze subscribers keep their current saved teams. Prelaunch editing also respects the paid team lock. Signup/onboarding still preserve existing preferences until this paid enrollment confirmation.

The bandwagon-token feature and its customer-facing section/copy have been removed. New users no longer receive a token initialization; historical metadata is retained and ignored.

Owner policy: drops ship seven days after each successful subscription charge. Canceling before seven days have elapsed and before shipment refunds the current charge and stops that shipment. Shipped cards are nonrefundable, without excluding mandatory remedies. Outside the window, the configured portal stops renewal at period end.

For subscription cancellation events, the webhook re-fetches Stripe state, validates the app subscription and customer ownership, and uses Stripe’s cancellation-request timestamp to evaluate eligibility even if delivery is delayed. An eligible invoice gets `dropfolio_fulfillment=canceled` and `dropfolio_canceled_at`; card-payment refunds use invoice/payment-specific idempotency keys and check already-refunded charges. The subscription then ends immediately without extra proration or a final invoice. Failed processing returns 500 so Stripe retries. Unsupported/manual payment arrangements need manual refund review rather than silently acknowledging success. No live refunds or cancellations were performed while implementing this policy.

Fulfillment remains manual. Before packing, check live subscription cancellation state and invoice metadata; never ship an invoice marked canceled. Do not ship earlier than the seven-day window. Mark shipped invoices with `dropfolio_fulfillment=shipped`. The code does not book postage, intercept a parcel, or update local inventory quantities. Monitor failed webhook deliveries and refund status in Stripe, particularly any unsupported payment or pending/failed refund. Shipping-delay exceptions and damaged/incorrect/missing cards go to support for manual resolution.

Automated tests cover current consent, invalid teams, locked-team resubscription, ownership, seven-day boundaries, shipped invoices, duplicate events, refund amount, and cancellation without proration. Interactive browser checks cover checkbox gating, searchable teams, locked state, outgoing form fields, and mobile width. The terms reflect owner-provided business rules; legal review is recommended before relying on them as a complete legal agreement.
