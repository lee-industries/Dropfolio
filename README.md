# Dropfolio

The storefront and marketing side of the card business:
- curated sets ("drops") sold whole at one flat price for a limited time, with mystery pulls when a set goes unsold
- a shop of single cards, each with its own title, description and price

Built with Next.js App Router and TypeScript.

Dropfolio is its own project. It shares a database with **Cardfolio** (the CardTrading app), which stays the vault and inventory manager. Dropfolio reads the vault to build sets and listings, and updates a card's status as it's listed and sold, so both apps always agree on what's in stock.

## Run locally

Requires Node.js 20.9+. Copy `.env` from CardTrading: same `DATABASE_URL` and `BLOB_READ_WRITE_TOKEN`. See `.env.example`.

```sh
npm install
npm run dev        # http://127.0.0.1:3001 (Cardfolio uses 3000)
npm test
npm run typecheck
npm run build
```

The storefront is at `/`, the shop at `/shop`, and the admin at `/admin`. Dropfolio creates its own tables on first use. Cardfolio's tables must already exist: open Cardfolio once if the database is new.

## How a drop works

```
draft ──publish──▶ on sale at one flat price ──┬─ someone buys it ─▶ SOLD to that buyer
                                               └─ unsold at the deadline ─▶ MYSTERY PULLS at one flat price
                                                                              └─ window ends ─▶ leftovers back to stock
```

1. **Curate** (admin): create a set, add cards from the vault (only *Available* cards), and set the terms:
   - the set price
   - when the sale opens and closes
   - the mystery pull price and how long the mystery window lasts

   The editor compares the set price and the total mystery revenue against the set's vault value.
2. **Publish:** the set appears in the store. Its price and dates lock, but the title and description stay editable. To change the terms, cancel the set (any time before it sells) and make a new one.
3. **On sale:** the first customer to buy takes every card, with one order. They give a name and email. Public pages show them as "Jordan K.", never their email.
4. **Unsold at the deadline:** every card becomes a sealed mystery pull. Each pull is a random card from the set at the flat price, revealed immediately, with its own order.
5. **Mystery window ends** (or every pull is taken): unpulled cards go back to standard inventory.

Deadlines are handled automatically, with no scheduled job: whenever the store or admin is loaded, any set past its deadline is settled first. Purchases and pulls are single atomic database statements, so two customers can't buy the same set, card or pull. A buyer sends the price they saw. If it has changed since, they're asked to refresh instead of being charged a different amount.

## The shop

Any Available vault card can be listed as a single:
1. In **Inventory**, click **List in shop**. The listing starts hidden. It's prefilled from the card, priced at the vault value, or cost + 30% if there's no value.
2. Write it up:
   - title and subtitle
   - description
   - price
   - optional "was" price, shown struck through with the % off
   - whether it's featured on the home page

   The editor shows the margin over cost and the price against the vault value.
3. Click **Show in shop**. Customers buy it at the listed price. **Hide** takes it out of the shop; **Remove listing** puts the card back to Available.

You can change the price and copy while a listing is live. The card's details and photos are refreshed from Cardfolio each time you save.

## Blog

The blog lives at `/blog`. It has a lead post, topic pages at `/blog/tag/<slug>`, post pages at `/blog/<slug>`, and the latest three posts on the home page.

Posts will eventually come from Ghost. For now they live in the app (`src/content/blog.ts`), and the pages read them in **Ghost Content API shape**:
- the same post, tag, author and pagination fields, in Ghost's snake_case
- Ghost's rules: only published posts, newest first, the first public tag as the primary tag, and reading time and excerpt worked out from the HTML

| File | What it is |
|---|---|
| `src/lib/blog/types.ts` | Ghost's types, and the `BlogSource` interface the pages use: browse/read posts, browse/read tags |
| `src/lib/blog/local.ts` | the in-app source |
| `src/lib/blog/index.ts` | picks the source (the in-app one for now) |

To add a post now, add it to `src/content/blog.ts`. Set `status: 'draft'` to keep it off the site.

**Connecting Ghost later:**
1. Write a `BlogSource` that calls the Content API.
2. Return it from `src/lib/blog/index.ts`.
3. Recreate the posts in Ghost and delete `src/content/blog.ts`.

The pages don't change. A Content API source maps each call like this:

| Call | Content API request |
|---|---|
| `browsePosts` | `posts/?include=tags,authors&page=&limit=&filter=tag:<slug>` |
| `readPost` | `posts/slug/<slug>/` |
| `browseTags` | `tags/?include=count.posts` |

## How it works with Cardfolio

Dropfolio never changes how Cardfolio stores cards. It reads `cards`, `pokemon_cards` and `sports_cards`, and only ever writes a card's **status**, **sold price** and **sold date**:

| In Dropfolio | Card status in Cardfolio |
|---|---|
| Added to a draft set, or listed (hidden) | Available → **Reserved** |
| Set published, or listing shown in the shop | → **Listed** |
| Set bought | **Sold**, with its share of the set price (split by vault value) |
| Mystery pull | **Sold**, at the pull price |
| Single bought | **Sold**, at the listing price |
| Removed from a draft, set cancelled, left over after mystery pulls, or listing removed | back to **Available** |

Dropfolio's own tables:
- `drops`: sets and their terms
- `drop_items`: the cards in each set, with a snapshot for the storefront
- `listings`: shop singles
- `orders`

Card photos come from the shared Blob store. Visitors can only load photos of cards the storefront shows: cards in a published set, or in a visible or sold listing. The rest of the vault stays private.

## Admin

- **Sets:** drafts, live, mystery pulls, finished. **New set** starts a draft with default terms: on sale from the next hour for 3 days, $100 for the set, then $25 pulls for 48 hours.
- **Set editor:**
  - terms, or just the title and description once published
  - cards in the set, and adding more from the vault (search, Pokémon or sports)
  - publish, cancel, and end mystery pulls early
- **Inventory:** the raw vault. It lists every card in any status and shows:
  - cost, estimated value, and the sold price and date
  - which set or listing the card is in
  - totals for stock and sold

  Filter by search, Pokémon/sports, or status, and list Available cards in the shop.
- **Shop listings:** in the shop, hidden, and sold, each opening the listing editor.
- **Orders:**
  - set purchases, mystery pulls and singles
  - the customer's name, email and cards
  - move each one from *Pending payment* to *Paid* to *Shipped*

**Sign-in is a placeholder:** one account, `admin` / `dropfolio-admin` unless `ADMIN_USER` and `ADMIN_PASSWORD` are set. The admin shows a warning while the example login is in use. Replace it with real authentication before more than one person uses the admin.

## Not built yet

- **Payments.** Orders are recorded as *pending payment* for you to collect. Mystery pulls reveal the card immediately, before payment, so add checkout (e.g. Stripe) before opening pulls to the public. Ideally the pull or purchase completes when payment succeeds.
- **Email.** No order confirmation or receipt emails yet; the admin has the email addresses.
- **Customer accounts.** Customers are identified by name and email only.
