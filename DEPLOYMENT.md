# Dropfolio coming-soon deployment

Production URL: https://dropfolio.cards. Repository: `lee-industries/Dropfolio`.
Keep the existing Clerk application `app_3O7R6ubpQXW1pccTzRZkWRzRn5M`.
Its production instance is `ins_3OCxNrlGC2odHD0PLN4v0cnMx49`; local development stays on the existing development instance.

## Current state

- The coming-soon page, signup, onboarding, and prelaunch favorite-team editor build locally.
- This release includes the current coming-soon website. Connect the Vercel project to `lee-industries/Dropfolio` and select the `main` branch.
- Clerk production was provisioned for `dropfolio.cards`. DNS, certificates, email DNS, and production authentication still need verification.
- No production keys have been copied into local env files or shown in chat.
- An empty Vercel project named `dropfolio` was created in `deeleetech-3845s-projects`. No Vercel deployment or domain cutover has been performed. Production environment variables still need configuring.
- DNS and Google OAuth setup are deliberately deferred to the next step at the user’s request.

## Clerk domain DNS

Open the [production Domains page](https://dashboard.clerk.com/apps/app_3O7R6ubpQXW1pccTzRZkWRzRn5M/instances/ins_3OCxNrlGC2odHD0PLN4v0cnMx49/domains).
Add these records at the DNS provider for `dropfolio.cards`. Most DNS dashboards expect the short Host value below; they append the domain automatically.

| Type | Host | Target/value |
| --- | --- | --- |
| CNAME | `clerk` | `frontend-api.clerk.services` |
| CNAME | `accounts` | `accounts.clerk.services` |
| CNAME | `clkmail` | `mail.zxe1119a000j.clerk.services` |
| CNAME | `clk._domainkey` | `dkim1.zxe1119a000j.clerk.services` |
| CNAME | `clk2._domainkey` | `dkim2.zxe1119a000j.clerk.services` |
| TXT | `_dmarc` | Keep existing: `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s` |

DNS is currently hosted by Squarespace (`nsa1`–`nsa4.squarespacedns.com`). Add the five CNAME records in Squarespace’s DNS settings. An existing strict DMARC policy was found; keep it unchanged instead of adding Clerk’s suggested `p=none` policy. Do not add a second DMARC record. If the provider offers proxying, Clerk verification records should be DNS-only. These are Clerk's records, separate from Vercel's records for the website. Use the exact website DNS records Vercel provides for this project; don't guess IP addresses or replace existing mail records.

After propagation, run from this project:

```sh
npx -y clerk@latest deploy status --mode agent
```

## Sign-in methods

Google sign-in was enabled in development. Production needs your own Google Cloud OAuth client, or Google can be disabled only on production for an email-only launch. Development settings stay separate.

If enabling Google now, configure these values in Google Cloud:

- Authorized JavaScript origins: `https://dropfolio.cards` and `https://www.dropfolio.cards`.
- Authorized redirect URI: `https://clerk.dropfolio.cards/v1/oauth_callback`.
- Set the OAuth consent screen's publishing status to **In production**, not Testing.
- Save the client ID and secret directly in Clerk's production Google connection. Never commit or paste the client secret into chat.

The production instance starts with no users. Development accounts, their teams, and their tokens are not automatically copied. Use a fresh real signup to check production after deployment.

## Vercel project

1. Sign into the existing Vercel account. CLI access, if needed: `npx -y vercel@latest login`.
2. Select or import `lee-industries/Dropfolio`. Confirm the intended project before linking or uploading secrets.
3. Framework: **Next.js**. Root directory: **`.`** (this repository is the app, not its parent workspace). Build command: `npm run build`. Install command: default/npm. Set Output Directory to `.next-store`, matching `next.config.ts` and the repository’s `vercel.json`.
4. The website currently points to Squarespace. Changing its root/www records moves the public website away from that host; leave mail records and Clerk records intact. Add `dropfolio.cards` to the project's Domains. Add `www.dropfolio.cards` only if desired and redirect it to the primary domain. Follow Vercel's DNS instructions for these website hosts.
5. Set the following **Production** environment variables before deploying the current source:

| Variable | Production value |
| --- | --- |
| `COMING_SOON` | `true` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Production instance publishable key (`pk_live_…`) |
| `CLERK_SECRET_KEY` | Matching production instance secret (`sk_live_…`); server-only |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL` | `/onboarding` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | `/onboarding` |
| `COMING_SOON_IMAGE` | Optional, e.g. `/brand/launch.jpg` after adding that public image |

Use Clerk's production API Keys page, not the development keys currently used locally. Keep development keys for localhost and appropriate Vercel previews. Environment changes require a new deployment, especially the publishable key bundled into browser code. No Stripe key is needed to collect prelaunch accounts: the storefront, checkout, and store APIs are gated while coming-soon mode is active. Do not upload the local Stripe admin key.

ClerkProvider already sends signup to `/onboarding`. Verify Clerk's production application URLs/paths also use `https://dropfolio.cards`, `/sign-in`, and `/sign-up`; these settings may not copy from development. Avoid configuring preview URLs as the production app's primary domain.

## Publish and verify

Review, commit, and push the current website source after checking the staging list. Local inventory folders, `.local-admin/`, `archive/`, env files, generated caches, and Vercel local state are ignored. Do not use `git add -f` on excluded local data. A Git push can trigger deployment if this repository is already connected to Vercel.

Before sharing the URL publicly, verify on a phone or private browser window:

- HTTPS works for `dropfolio.cards` and Clerk's domain status reports complete.
- Home, direct product URLs, and checkout links reach the coming-soon page.
- Signup verifies email, onboarding saves profile/team preferences, and setup returns to the launch page.
- The saved teams appear; Edit updates them without changing bandwagon tokens.
- Sign-out/sign-in restores the same saved profile.
- Whatnot opens the correct profile; Tuesday 8 PM Central and $1 starting bids are displayed.
- Store APIs return the paused response while the coming-soon switch is on.
- Neither admin nor raw inventory is accessible from the deployed application.

There is no database or additional preference-storage service to provision. Clerk stores accounts and preferences. Stripe billing/subscriptions remain a later launch phase.

## Release-day switch

`COMING_SOON` does not switch off on a date. Keep it `true` for prelaunch signups. Set it to `false` and redeploy only when the storefront and subscription/billing experience are ready. This restores normal storefront routing and closes free prelaunch team editing.

Official references: [Clerk production setup](https://clerk.com/docs/guides/development/deployment/production), [Clerk on Vercel](https://clerk.com/docs/guides/development/deployment/vercel), [Vercel environment variables](https://vercel.com/docs/environment-variables).

## Vercel 404 after a successful build

The initial hosting project had its framework unset (Other). In that mode the Next.js build can succeed while Vercel publishes only static files, leaving `/` and `/coming-soon` at platform 404. The repository now pins `framework: "nextjs"` in `vercel.json`, and the project preset is Next.js. Set Output Directory to `.next-store` to match `distDir` in `next.config.ts`; the default `.next` causes `NEXT_OUTPUT_DIR_MISSING` on this project. No catch-all HTML rewrite is needed. Set `COMING_SOON=true` and matching Clerk keys before redeploying.

The temporary `https://dropfolio-eosin.vercel.app` test site uses the existing Clerk **development** instance by user choice, with `COMING_SOON=true`. This is separate from the intended `dropfolio.cards` production launch. Replace both Clerk keys with a matching production pair and complete domain DNS/Google setup before collecting real customer registrations.
