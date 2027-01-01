# Dropfolio

Standalone sports-card storefront powered by Stripe. Cardfolio is shelved: this app no longer reads or writes its database or photo store. The blog remains local.

## Run

Requires Node 20.9+. Configure the Clerk keys described below and set `STRIPE_SECRET_KEY` in `.env.local` (or your deployment environment), then run:

```sh
npm install
npm run dev
# http://localhost:3001
npm test
npm run build
npm run typecheck
```

No database, Blob token, admin credentials, or webhook secret is needed. Existing unused environment variables can be removed from your deployment. The currently configured local Stripe key is test mode; real sales require a live key and live products/links.

## Manage cards in Stripe

Create an active Product with its card name, description, photos, and an active fixed one-time **default price**. It appears automatically in `/drops`; Payment Links are not required. Prices are read from Stripe on every request. Recurring, variable, and tiered prices are excluded. Archive a product or set product metadata `dropfolio=hidden` to remove it.

The Buy button rechecks the product and price, then starts Stripe Checkout for quantity 1 with US shipping address collection. Stripe hosts payment and confirmation. Manage payments, receipts, refunds and fulfillment in Stripe. Product management runs only in the ignored local admin tool.

Stock is manual: archive sold products in Stripe. Checkout does not reserve inventory, automatically archive sold products, or prevent simultaneous purchases of the same card. Existing checkout sessions may remain payable after archival. No local orders or inventory database is used. Shipping rates and tax calculation are not added by this checkout implementation.

The former local drop scheduling, mystery pulls, inventory admin, shared database writes, and photo proxy have been removed. Existing database data is untouched. The previous integration code (including pre-existing local edits) is preserved in `archive/cardfolio-integration.tar.gz` for reference, outside the build.

Blog posts remain in `src/content/blog.ts` with the existing Ghost-shaped source interface.

## Verification

Automated tests cover catalog eligibility, price mapping and currency formatting, plus the blog. For an end-to-end check, create a test product with a default price, confirm its photos and price appear, buy using Stripe test payment details, then archive the product and confirm it disappears. No real charge is made by the development checks.


## Authentication and preferences

Clerk application **DropFolio.com**, `app_3O7R6ubpQXW1pccTzRZkWRzRn5M`, is linked through the Clerk CLI. No replacement application was created. Local keys were configured by the CLI in ignored `.env`. `@clerk/nextjs` provides sign-in, sign-up, session cookies, sign-out, and account/session management. Next.js 16 uses `src/proxy.ts`; authorization is enforced again at each protected resource.

- Public content: home only. Sign-in/sign-up and Clerk session routes remain accessible for authentication. Shop, blog, product checkout, account and settings require authentication and completed onboarding.
- Signed-in: `/onboarding`, `/settings`, `/account` (Clerk profile, security, and session controls), `GET /api/me/preferences`, `PATCH /api/me/preferences`.
- The deployed site has no `/admin` route or management API. Product management is a separate local process, excluded from Git and Vercel.

Dropfolio defines exactly two custom public preference fields:

```ts
interface UserMetadata {
  primary_team: string | null;
  secondary_team: string | null;
}
```

Use registered stable IDs from `src/lib/user-preferences.ts`, e.g. `nba:hou` and `nfl:hou`. Names are not accepted. Extend the registry deliberately for future leagues. `GET /api/me/preferences` reads the current Clerk user directly and normalizes missing fields to null, without writing during initialization. Existing strings are preserved, including retired identifiers. `PATCH` accepts only these fields (one or both), validates against the registry, and derives the user ID from the authenticated session. It rejects client-supplied user IDs, roles and other fields. Browser PATCH requests must have a matching Origin. Clerk merges the submitted keys, preserving omitted preferences and unrelated existing metadata. Clerk removes keys patched to null; normalized reads still return null. Preferences remain in Clerk without a separate database. The new-user wizard is documented below. Clients may reload the Clerk user after updates; we do not rely on potentially stale session metadata claims.

Clerk owns accounts, sessions, and preferences. Stripe subscription billing remains a separate integration; Clerk Billing is not enabled. Dropfolio is the intended owner of variants, orders, inventory and fulfillment; those systems are not implemented by this authentication change. The existing manual Stripe catalog/checkout continues to work.

### Vercel configuration

1. In the **same Clerk application**, configure its production instance, production domain and DNS as instructed by Clerk. The production instance for `dropfolio.cards` is provisioned; DNS and OAuth setup remain pending as described in [DEPLOYMENT.md](./DEPLOYMENT.md). Configure any desired OAuth providers there.
2. Add `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` from that production instance to Vercel Production environment variables. Use development keys only for local development/appropriate previews. Never prefix the secret key with `NEXT_PUBLIC_`.
3. Add the storefront `STRIPE_SECRET_KEY` as a restricted Stripe key with catalog read access and Checkout Session creation. Product-management write credentials belong only on your local machine. Remove obsolete `CLERK_ADMIN_USER_IDS` environment values. Sign-in/up routes and `/onboarding` fallback redirects are explicitly configured in ClerkProvider; matching env examples are provided.
4. Vercel framework preset: Next.js, root directory: `.` for the `lee-industries/Dropfolio` repository, build: `npm run build`. Redeploy after changing publishable keys (they are bundled at build time). Use the domain configured in Clerk for production and configure preview domains as needed in Clerk.
5. Verify sign-up, sign-in, sign-out, session/account controls, guest API rejection, and authenticated preference read/update on your deployed domain. No test users have been created or existing user metadata changed by this setup.

Followed the official [Clerk Next.js quickstart](https://clerk.com/docs/nextjs/getting-started/quickstart) and [metadata update behavior](https://clerk.com/docs/reference/backend/user/update-user-metadata). `npm test` covers missing-value defaults, validation, and preservation of existing preferences. Clerk CLI `doctor` verifies the linked application and local keys. Build/type checking does not replace an interactive sign-in test.

Local scripts bind to `localhost` for Clerk development handshake compatibility. Authentication and onboarding are checked in each protected page and handler using `src/lib/server/access.ts`. Checks read the Clerk user on the server, scoped to the current request. Blog metadata entry points are gated too. Interactive signed-in preference updates and session controls still require a browser smoke test with your account.


## New-user profile flow

New sign-ups go to `/onboarding`. Sign-in fallback also enters the flow; users who finished setup are redirected to `/settings`. Opening Settings or Account before completing setup returns the user to onboarding. Only the homepage remains public content. Signed-out users are sent to sign-in; signed-in users without completed onboarding and two valid distinct teams are sent back to the wizard. API/checkout requests return 401 for guests and 403 for incomplete onboarding.

The three-step wizard collects first name and optional last name, then two distinct NFL/NBA teams, and shows a review before saving. The picker has All/NFL/NBA filters, case-insensitive multiword search across name/city/abbreviation, alphabetical results with a count, clear-filters controls, selected-state indicators, disabled duplicate choices, and sticky primary/secondary summaries. Picks may be across leagues or within one league. Existing saved team preferences are preserved during initialization. Team labels live in `src/lib/teams.ts`; the saved IDs remain stable.

The authenticated server action validates profile fields and team IDs, derives the user from the session, saves names to Clerk's built-in fields, and merges the two public team preferences. Clerk private metadata stores `onboarding_completed: true` and `bandwagon_tokens: 1` by default. Existing valid token balances, including zero, are preserved. Completed onboarding submissions do not repeat writes or grant tokens. No preference, token, or profile tables are added.

`/settings` shows saved name, email, primary and secondary team, and token balance. It links to the existing Clerk account/security page. **Jump teams** is disabled and labeled coming soon. There is no token-spending endpoint. Once onboarding completes, the preferences PATCH endpoint rejects team changes with 409 so the disabled UI cannot be bypassed through that endpoint. The future team-switching feature must implement its own concurrency-safe token spend and audit logic before being enabled.

No real Clerk users were created or changed by automated verification. Test the full wizard with your own signed-in account before release; saves write to that account in the configured Clerk instance.

Incomplete, missing, or duplicate team preferences return to onboarding for repair. Valid existing picks and token balances are preserved. Protected content cannot be unlocked simply by setting the completion flag without valid preferences. New pages/handlers must call the shared access guard before reading or mutating protected resources.


## Drops page and Rookie membership

`/drops` replaces the former Shop page. `/shop` and its nested URLs permanently redirect to matching `/drops` routes, including existing product and checkout links. Navigation and Stripe success/cancel URLs use the new route. Authentication and onboarding guards remain enforced.

The bronze Rookie membership header shows the collector name, favorite player, and drops received. All users currently receive the Rookie presentation. `dropMembership()` in `src/lib/drop-profile.ts` is the adapter for future subscription and fulfillment data; it deliberately returns zero received drops until actual fulfillment is connected. It does not infer fulfilled drops from catalog size or purchases. No paid subscriptions or counters are written by profile forms.

Favorite player is optional during onboarding and editable in Settings. It is stored as Clerk private metadata `favorite_player`, validated server-side to 80 characters, and merged without changing team preferences, tokens, or onboarding status. Missing values show an add-player link in the membership header. No new custom public metadata fields are introduced.

Stripe product cards use one horizontal row per product on desktop, then stack the image above the details on mobile. Desktop and 390px mobile component previews were visually checked with fixture data; the mobile layout has no horizontal overflow. Signed-in profile saves still need an interactive browser smoke test with your account.


## Looking for / packing preferences

The membership header now displays **Looking for**, replacing favorite player with an optional 160-character freeform collecting note (players, sets, parallels, eras, etc.). Onboarding and Settings both provide a textarea with a live character counter. The header wraps the complete note on mobile rather than hiding packing details behind truncation.

Notes live in Clerk private metadata `looking_for`, tied to the authenticated Clerk user ID, so future packing/admin tools can read them through the Clerk Backend API. Server actions validate the length, normalize line breaks/whitespace for compact display, and merge only the note field. Users cannot update tier, tokens, other accounts, or drops-received counts through this form. Clearing saves an empty string. Existing `favorite_player` values are used as a fallback until a collecting note has been explicitly saved; there is no bulk user-data migration. Public metadata remains limited to the existing team fields.


## Local product management

The website's `/admin` page, admin link, and old example-login constants are removed. Admin product mutations are NOT part of the Next.js build. The separate `.local-admin/` directory and historical `archive/` are ignored by Git and explicitly excluded in `.vercelignore`; local credentials remain in ignored env files. These local files intentionally will not be available in a fresh Git clone—keep a local backup.

On this computer, run `npm run admin:local`, then open **http://127.0.0.1:3002**. This is separate from the website on localhost:3001. The process only binds to 127.0.0.1 and refuses startup on Vercel/CI. It validates local Host, browser Origin, and a per-process request token; no public tunnel or Clerk admin login is involved.

The product desk lists active/inactive Stripe products, searches by name or ID, toggles availability, and offers **Copy & edit**. Edit the source title, description, price, currency, and photo URLs, then create an inactive copy. Copies have new Stripe IDs and prices; the source stays unchanged. Activate the new product separately when ready. Existing Checkout sessions may remain payable after deactivation; this does not cancel orders or manage stock quantities.

Set `LOCAL_ADMIN_STRIPE_SECRET_KEY` in `.local-admin/.env` for a dedicated local key with Products/Prices permissions. Until then the tool uses the existing local `STRIPE_SECRET_KEY` as a fallback. Never upload the management key to Vercel or GitHub. The website still needs a server-only Stripe key for product/price reads and Checkout Session creation; **replace any existing full-access key in Vercel with a restricted key**, test checkout, and rotate/revoke the previous broad key if needed. Local code removal does not revoke credentials already saved in a deployment or Git history. No Vercel credentials were changed or deployment performed by this update.

Three clearly labeled example products were added to the connected **test** catalog only: Rookie single ($18), Graded sports card ($35), and Collector starter pack ($55). They have no photos or real inventory claim and can be deactivated or copied in the local product desk. Existing card products were not changed. No external card-data API or paid service was configured.


## Singles and collections

Stripe product metadata `dropfolio_type` is `single` or `collection`. Existing non-subscription test products were tagged as singles without changing other metadata. Subscription products were skipped, and recurring prices remain excluded from the catalog. Untagged products default to singles for compatibility.

Collections can also set `card_count` to a positive integer. The Drops page renders active Collections first, then Singles, with separate headings and counts. Collection rows show up to three photos and link to all product photos/details. Inactive products remain absent. The local Copy & edit form supports product type and collection card count.

Test examples: **Houston Hometown**, active, $75, three Houston cards, three placeholder photo URLs; **Christmas Special**, inactive, $100, five Christmas-themed cards and five placeholder photo URLs. These use `collection_slug` metadata for repeatable setup. Placeholder images are clearly identified in descriptions; replace them with the actual card photos before real sales.

## Run local services together

Run `npm run dev` from Dropfolio. It starts the storefront at http://localhost:3001 and the local admin at http://127.0.0.1:3002. Keep that terminal open; Ctrl+C stops both and their workers. If either service fails/exits, the other is stopped too. Occupied ports cause an error before startup rather than silently attaching to another process. `npm run dev:storefront` starts only Next.js. `npm run admin:local` remains available for standalone admin work.

The supervisor contains no admin credentials or management routes. In fresh clones where the ignored local admin is absent (or Vercel/CI), it starts only the storefront. Production `build`/`start` commands continue to run the storefront alone.

## Compact tier bar

Drops now shows a compact bronze membership bar with the user’s primary/secondary team logos on the left, centered Rookie tier name, and a Tier details link on the right. Team logos use ESPN CDN URLs with abbreviation fallbacks if unavailable. Tier details and the drops-received count are available in Settings; Looking for remains saved/editable there. Local inventory reads `dropfolio_inventory_cards/nfl/inventory.json` and `dropfolio_inventory_cards/nba/inventory.json`; each sport’s image paths stay relative to its subfolder. The unified inventory root remains excluded from Git/Vercel.


## Monthly and Whatnot highlights

Home and the top of Drops share the same two-card highlights section. Desktop shows Monthly highlight alongside Whatnot highlight of the week; mobile stacks them. Empty slots show clear coming-soon placeholders.

In the LOCAL inventory search, select an NFL/NBA card and use **Set as Monthly highlight** or **Set as Whatnot weekly highlight**. The two slots are independent. Selecting an already-featured card offers removal. A confirmation explains that the selected card details and photo become public.

Local selection IDs are saved only in ignored `.local-admin/highlight-selections.json`. The admin prepares a sanitized public snapshot in `src/content/highlights.json` and copies the selected front photo (or back if the front is missing) to `public/highlights/` with a content-hashed filename. Only title, public description and image are exported. Notes, IDs, costs, inventory tiers, source paths and the full dataset are not exported. Removing a highlight clears its snapshot and removes its copied image if neither slot still uses it. The original inventory/photos remain unchanged and ignored.

Local Next.js reflects the published content after saving; deployment requires committing/deploying the public manifest and selected public images with the website. These intentionally public highlight assets are distinct from the excluded inventory folders. The admin does not push commits or deploy automatically. No Whatnot API or automatic stream lookup is configured; this phase features a selected inventory card in the Whatnot weekly slot.

## Membership navigation

The Rookie membership banner is now part of the shared site navigation, including on the homepage. Signed-in users see their favorite team badges, centered tier, tier-details/finish-setup link, and Clerk account menu. Signed-out users see Sign in and Sign up CTAs. The standalone Drops banner was removed. Profile reads reuse request-scoped caching with the protected-page access checks; authorization/onboarding rules are unchanged. Mobile navigation keeps both page links and account controls visible. Member and guest previews were checked at 1440px, 390px, and 320px with no horizontal overflow.

## Sports-only branding

The website uses the supplied Dropfolio Whatnot badge unchanged at public/brand/dropfolio-profile.jpg. Navigation, homepage hero, footer, favicon, metadata, editorial panels and Clerk accents now follow black, metallic silver, and gold. Rookie membership keeps its bronze identity. Customer-facing content is sports cards only; the old gaming-card post/tag was replaced with sports collecting content, and outdated automated mystery-pull claims were removed. The hero describes football, basketball and baseball collecting without changing the NFL/NBA inventory schemas or claiming new stock.

## Singles inventory grid

Singles on Drops now use image-first, fully clickable tiles linking to /drops/<product-id>. Desktop shows three per row, tablet/most phones show two, and narrow screens show one. Tiles retain full card photos without cropping, a compact title and price, keyboard focus styling, and a no-photo placeholder. Full descriptions and purchase controls remain on the detail page. Collection rows are unchanged.


## Monthly offer and Tuesday Whatnot funnel

The two homepage/Drops panels now have distinct CTAs. The monthly panel shows its linked offer price and Claim the monthly drop when available, retains the featured image with an Out of stock treatment after it becomes unavailable, and uses a separate availability-error state instead of claiming a sale occurred. No fabricated countdown, viewer count or discount is shown.

In the local inventory detail view, select the matching active one-time **Stripe product** before setting the Monthly highlight. This creates a Payment Link restricted to one completed purchase, records `dropfolio_monthly_link` on that Stripe product, and publishes the product/link IDs with the sanitized snapshot. The storefront reads the link/line items live. Both the monthly CTA and the product's regular checkout use the capped link. Inactive/sold capped products disappear from the purchasable catalog. Replacing or clearing the editorial highlight does not remove the product's purchase limit, and re-featuring the same product reuses its original link. Use a new Stripe product for genuinely different physical stock. A capped link retains its original linked price; the UI displays that linked price.

Stripe can deactivate a Payment Link automatically when its completed-session limit is reached. Manual deactivation or product archival also displays Out of stock, so the copy says no longer available rather than falsely asserting a sale. Network/permission errors display availability unavailable. Vercel's restricted storefront key needs Products/Prices and Payment Links read permissions in addition to its existing Checkout permissions. The local management key needs Payment Links creation and product metadata updates. No real links were created by implementation tests.

Whatnot uses https://www.whatnot.com/user/dropfolio, with **Tuesdays at 8:00 PM Central (America/Chicago)** and a **$1 starting bid** for the selected weekly card. The CTA opens that profile, not a fabricated individual-show URL. This is static schedule promotion, not live stream status. Select the auction card through the existing Whatnot weekly highlight control. Public settings are in `src/content/promotion-settings.json`. Selected public content still needs deployment to update Vercel.

## Collector’s Corner

The homepage’s **Suggest next drops** CTA scrolls to a compact mobile form: Player / Team / Other, a 300-character text box, Submit, and the user’s suggestion count. Guests see a blurred sign-in/sign-up gate. Incomplete accounts must finish onboarding before submitting.

`POST /api/me/suggestions` requires an authenticated, onboarded account and same-origin requests. The server validates the topic, text, and retry ID, derives the user from the session, and merges `suggestion_count` and `latest_suggestion` (topic, text, request ID, server timestamp) into Clerk **privateMetadata**. Existing metadata stays unchanged; publicMetadata retains the two team preference fields. Only the count is sent to the page. The latest feedback replaces the previous feedback; this is not a full submission archive. No daily limit is enabled yet.

The counter defaults to zero without initializing or overwriting user data. It advances only after Clerk confirms a save, persists across visits, and deduplicates immediate retries of the latest submission. Per-user writes are serialized within a server instance. Clerk metadata offers no atomic increment across Vercel instances, so simultaneous cross-instance submissions can undercount; treat this as a fun engagement count, not a billing/rewards ledger. A transactional store is needed if strict counting/history or a daily limit is introduced later.

## Coming-soon launch mode

Set server-only `COMING_SOON=true` to pause the storefront and direct visitors to `/coming-soon`, promoting **February 1, 2027**. Local `.env` currently enables this preview. On Vercel, add the variable to the intended environments and redeploy. Set it to `false` (or remove it) and restart/redeploy to restore the regular site. This is a manual switch; it does not turn off automatically on launch day.

The global Next.js proxy allows `/sign-in/*`, `/sign-up/*` (including verification/SSO callbacks), `/onboarding`, Clerk frontend routes, and site assets. Other pages redirect to the launch page, including direct product/checkout links. Store APIs return `503` JSON while paused. Existing per-resource authentication and onboarding checks still apply. Local admin is a separate loopback server and is unaffected.

New customers can create accounts and complete the existing wizard during prelaunch. Completion returns to the launch page; completed profiles see confirmation that their team picks are saved. No new waitlist table or email campaign is created. Normal onboarding returns to Settings when launch mode is off.

The page promotes the existing Whatnot profile at https://www.whatnot.com/user/dropfolio, Tuesdays at 8:00 PM Central, with **$1 starting bids**. Its schedule and link use `src/content/promotion-settings.json`. To replace the branded artwork later, add an image such as `public/brand/launch.jpg`, set `COMING_SOON_IMAGE=/brand/launch.jpg`, and restart/redeploy. Supported formats: JPG, JPEG, PNG, WebP, AVIF. Leave it blank for the current branded fallback. The page itself does not generate an image.

During coming-soon mode, the launch page displays the signed-in user’s saved primary and secondary teams, or a prompt to set them through onboarding. **Edit** opens `/onboarding/teams`, reusing the searchable NFL/NBA picker without replaying the profile wizard. Its authenticated server action permits updates only while `COMING_SOON=true`, validates two distinct supported IDs, and merges only those two public metadata fields. It never changes onboarding completion, other profile data, or bandwagon tokens. Normal post-launch team locks remain in place. Monthly-drop marketing includes free packing and shipping.

For the coming-soon release on `dropfolio.cards`, follow [DEPLOYMENT.md](./DEPLOYMENT.md).
