/**
 * Sample blog content, written the way it would be in Ghost: each post's title, slug, HTML body, excerpt, tags and
 * authors. The blog reads it through src/lib/blog, which returns it in Ghost Content API shape. When the blog moves to
 * Ghost, these posts can be recreated there and this file deleted.
 *
 * Tags and authors are referenced by slug; a post's first tag is its primary tag.
 */
import type { LocalBlog } from '@/lib/blog/local';

export const BLOG: LocalBlog = {
  authors: [
    { id: 'author-dropfolio', name: 'Dropfolio', slug: 'dropfolio', bio: 'Curated Pokémon and sports card drops.' },
  ],
  tags: [
    { id: 'tag-drops', name: 'Drops', slug: 'drops', description: 'How Dropfolio sets, mystery pulls and the shop work.' },
    { id: 'tag-guides', name: 'Guides', slug: 'guides', description: 'Collecting know-how, from grading to parallels.' },
    { id: 'tag-pokemon', name: 'Pokémon', slug: 'pokemon', description: 'Pokémon TCG cards, sets and languages.' },
    { id: 'tag-sports', name: 'Sports', slug: 'sports', description: 'Baseball, basketball and football cards.' },
    { id: 'tag-grading', name: 'Grading', slug: 'grading', description: 'Slabs, grades and what they mean for value.' },
  ],
  posts: [
    {
      id: 'post-how-sets-work',
      title: 'How Dropfolio sets work',
      slug: 'how-dropfolio-sets-work',
      status: 'published',
      published_at: '2026-11-24T15:00:00.000Z',
      featured: true,
      custom_excerpt: 'Every drop is a hand-built set at one flat price for a limited time. Here’s what happens from the moment a set goes on sale to the last mystery pull.',
      tags: ['drops', 'guides'],
      authors: ['dropfolio'],
      html: `
<p>Every Dropfolio drop starts as a set we build by hand: cards that belong together, from one chase card down to the supporting pieces. Each set goes on sale at <strong>one flat price</strong> for a limited time.</p>
<h2>Take the whole set</h2>
<p>While a set is on sale, the first person to buy it gets every card in it. There's no bidding and no waiting for an auction to close. The price you see is the price you pay, and if it changes before you check out you'll be asked to refresh instead of being charged something different.</p>
<h2>Not taken? It becomes mystery pulls</h2>
<p>If nobody buys the set before the clock runs out, it's sealed into individual <strong>mystery pulls</strong>. Each pull is one random card from the set at a single low price, and you see what you got the moment you pull it. The set's page still shows every card that's in there, so you know the odds.</p>
<h2>What's left goes back</h2>
<p>When the mystery window closes, or every pull is gone, any cards left over go back into the collection. Some of them turn up again later, in a new set or as singles in the <a href="/shop">shop</a>.</p>
<blockquote>Watch the <a href="/#sets">sets on sale</a> on the home page. Sets come and go quickly.</blockquote>`,
    },
    {
      id: 'post-mystery-pulls',
      title: 'Mystery pulls, explained',
      slug: 'mystery-pulls-explained',
      status: 'published',
      published_at: '2026-11-26T15:00:00.000Z',
      tags: ['drops'],
      authors: ['dropfolio'],
      html: `
<p>A mystery pull is the second life of a set that didn't sell whole. Instead of one buyer taking everything, every card in the set becomes its own sealed pull at the same flat price.</p>
<h2>You can see what's in the set</h2>
<p>Nothing is hidden about the contents: the set's page lists every card that's still sealed. What you don't know is which one you'll get. That's the fun of it, and the reason the price per pull is usually well under the value of the best cards in the set.</p>
<h2>Every pull is fair</h2>
<p>Each pull picks a random card from the ones still sealed, and a card can only be pulled once, even if two people pull at the same second. Pulled cards are marked as gone on the set's page so everyone sees how many are left.</p>
<h2>When pulls close</h2>
<p>Pulls stay open for a set window after the sale ends, or until every card has been pulled. Whatever's left after that goes back into the collection.</p>`,
    },
    {
      id: 'post-raw-vs-graded',
      title: 'Raw vs graded: what a slab means for a card',
      slug: 'raw-vs-graded',
      status: 'published',
      published_at: '2026-11-18T15:00:00.000Z',
      custom_excerpt: 'PSA, BGS, CGC: what grading companies do, what the numbers mean, and when a raw card is the better buy.',
      tags: ['grading', 'guides'],
      authors: ['dropfolio'],
      html: `
<p>A <strong>raw</strong> card is just the card. A <strong>graded</strong> card has been sent to a grading company, inspected, given a grade, and sealed in a tamper-evident plastic case: the slab.</p>
<h2>What the grade measures</h2>
<p>Graders look at four things: <em>centering</em> (how evenly the borders frame the picture), <em>corners</em>, <em>edges</em> and <em>surface</em> (scratches, print lines, dents). Most graders use a 1–10 scale, where 10 is as close to perfect as the card gets.</p>
<ul>
<li><strong>PSA</strong> is the most widely traded. A PSA 10 is “Gem Mint”.</li>
<li><strong>BGS</strong> (Beckett) adds half-point grades and can print subgrades for each of the four areas.</li>
<li><strong>CGC</strong> grades many trading card games, including Pokémon, on its own 1–10 scale.</li>
</ul>
<h2>Why it matters for price</h2>
<p>The grade is a trusted, second opinion on condition, so a high grade can be worth many times the raw card. Every slab also carries a certification number you can look up on the grader's site to check it's genuine.</p>
<h2>When raw is the better buy</h2>
<p>Grading costs money and takes time, and not every card earns a top grade. For cards you want to play with or display, or where the grade wouldn't add much, raw is often the smarter way in. Every card in our sets and shop is labelled as raw or with its grader and grade.</p>`,
    },
    {
      id: 'post-japanese-pokemon',
      title: 'Why collectors chase Japanese Pokémon cards',
      slug: 'japanese-pokemon-cards',
      status: 'published',
      published_at: '2026-11-20T15:00:00.000Z',
      tags: ['pokemon', 'guides'],
      authors: ['dropfolio'],
      html: `
<p>The Pokémon Trading Card Game started in Japan, and Japanese sets still come out first. Many collectors keep a Japanese side to their collection, and some collect nothing else.</p>
<h2>What's different</h2>
<ul>
<li><strong>Different sets.</strong> Japanese releases are often split and combined differently from the English sets they become, and some cards and promos only ever came out in Japanese.</li>
<li><strong>The look.</strong> Collectors often prize Japanese cards for their print and card-stock quality, and the art is the same.</li>
<li><strong>Price.</strong> Japanese versions of popular cards can cost less than their English twins, which makes them a good way into a chase card.</li>
</ul>
<h2>How we label them</h2>
<p>Every card on Dropfolio shows its language when it isn't English. Look for the <em>Japanese</em> tag on set pages and in the <a href="/shop?kind=pokemon">Pokémon shop</a>.</p>`,
    },
    {
      id: 'post-reading-sports-cards',
      title: 'Reading a sports card: parallels, inserts and serial numbers',
      slug: 'reading-a-sports-card',
      status: 'published',
      published_at: '2026-11-28T15:00:00.000Z',
      tags: ['sports', 'guides'],
      authors: ['dropfolio'],
      html: `
<p>Two cards of the same player from the same product can be worth wildly different amounts. The difference is usually in a few words on the listing: the parallel, the insert set, and the serial number.</p>
<h2>Base, parallels and inserts</h2>
<ul>
<li>The <strong>base</strong> card is the standard version in the main set.</li>
<li>A <strong>parallel</strong> is the same card in a different finish or color: Silver, Gold, a refractor. Rarer parallels are worth more.</li>
<li>An <strong>insert</strong> is a card from a themed subset inside the product, with its own design and numbering.</li>
</ul>
<h2>Serial numbers</h2>
<p>Some parallels are stamped with a number like <strong>37/50</strong>: this is copy 37 of only 50 made. The lower the print run, the scarcer the card. A card numbered to the player's jersey number, or a 1/1, gets extra attention.</p>
<h2>Where to find it on Dropfolio</h2>
<p>Our sports cards list the year, manufacturer and product first, then any insert set, parallel, card number and serial number. For example: <em>2023 Panini Prizm · Gold · #101 · 7/10</em>.</p>`,
    },
    {
      id: 'post-draft-holiday',
      title: 'Holiday drop schedule',
      slug: 'holiday-drop-schedule',
      status: 'draft',
      published_at: '2026-12-15T15:00:00.000Z',
      tags: ['drops'],
      authors: ['dropfolio'],
      html: '<p>Draft: not shown on the site until it’s published.</p>',
    },
  ],
};
