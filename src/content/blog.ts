/** Local sports-card editorial content, using the existing Ghost-shaped source. */
import type { LocalBlog } from '@/lib/blog/local';
export const BLOG: LocalBlog = {
  authors: [{ id: 'author-dropfolio', name: 'Dropfolio', slug: 'dropfolio', bio: 'Sports cards. Made personal. Singles, collections, and stories from the live table.', profile_image: '/brand/dropfolio-profile.jpg' }],
  tags: [
    { id: 'tag-drops', name: 'Drops', slug: 'drops', description: 'Sports-card singles, curated collections, and what’s in the spotlight.' },
    { id: 'tag-guides', name: 'Guides', slug: 'guides', description: 'A closer look at collecting sports cards.' },
    { id: 'tag-sports', name: 'Sports cards', slug: 'sports', description: 'Football, basketball, and baseball collecting.' },
    { id: 'tag-grading', name: 'Condition', slug: 'grading', description: 'Raw cards, slabs, and checking the details.' },
    { id: 'tag-live', name: 'The live table', slug: 'live-table', description: 'Whatnot spotlights and the stories behind the cards.' },
  ],
  posts: [
    {
      id: 'post-how-sets-work', title: 'Singles, collections, and your next drop', slug: 'how-dropfolio-sets-work', status: 'published', published_at: '2026-11-24T15:00:00.000Z', featured: true,
      custom_excerpt: 'A card for your team, or a collection built around a theme. Find your way into the next Dropfolio drop.', tags: ['drops', 'guides'], authors: ['dropfolio'],
      html: `<p>Dropfolio is for sports-card collectors who know their teams and look forward to the next drop. Start with a player you follow, a favorite franchise, or a set you want to build.</p><h2>A single for your collection</h2><p>Singles are individual cards. Open a listing to see its photos, description, and price before continuing to Stripe checkout.</p><h2>A collection with a shared story</h2><p>Collections bring multiple cards into one product, with a theme such as a hometown team or a seasonal selection. Read the description to see what is included and check the images for the individual cards.</p><h2>Follow the spotlight</h2><p>The monthly and Whatnot weekly highlights feature selected cards from our inventory. Visit <a href="/drops">Drops</a> to explore the current singles and collections.</p>`,
    },
    {
      id: 'post-collect-your-team', title: 'Build a collection around your team', slug: 'collect-your-team', status: 'published', published_at: '2026-11-26T15:00:00.000Z', tags: ['sports', 'guides'], authors: ['dropfolio'],
      html: `<p>A team collection gives every card a place. It might follow a favorite player, a rookie class, a season you remember, or the franchise you grew up watching.</p><h2>Choose your focus</h2><p>Start with something personal. A small group of cards you enjoy can be more satisfying than a stack bought without a plan.</p><h2>Tell us what you’re looking for</h2><p>Your Dropfolio profile has primary and secondary team preferences. Use the Looking for note in <a href="/settings">Settings</a> to jot down players, sets, eras, or parallels that interest you.</p><h2>Leave room for a surprise favorite</h2><p>Browse the collections alongside the singles. You may find a supporting player, a different design, or a card that brings back a game you had almost forgotten.</p>`,
    },
    {
      id: 'post-raw-vs-graded', title: 'Raw or graded? Look at the card first', slug: 'raw-vs-graded', status: 'published', published_at: '2026-11-18T15:00:00.000Z', tags: ['grading', 'guides'], authors: ['dropfolio'],
      custom_excerpt: 'Photos, condition notes, and the label on the slab all help you understand the card in front of you.',
      html: `<p>A raw card is an unslabbed card. A graded card comes in a grading company’s holder with a label identifying the card and its assessment.</p><h2>Read the listing and label</h2><p>Check the player, year, set, card number, and any parallel information. On a slab, check the grading company and the label details rather than relying on the listing title alone.</p><h2>Use both sides</h2><p>Front and back photos can reveal details that a quick glance misses. Look at corners, edges, surface marks, and the overall presentation. Ask for clarification when a detail matters to you.</p><h2>Collect what you enjoy</h2><p>Condition is one part of the decision. Your connection to the player, team, or design matters too. Browse the <a href="/drops">current drops</a> with your own collecting goals in mind.</p>`,
    },
    {
      id: 'post-live-table', title: 'From the live table to your collection', slug: 'from-the-live-table', status: 'published', published_at: '2026-11-20T15:00:00.000Z', tags: ['live-table', 'sports'], authors: ['dropfolio'],
      html: `<p>If you know Dropfolio from Whatnot, you’ll recognize the black, silver, and gold. The website is another place to follow the cards and the collection.</p><h2>A weekly spotlight</h2><p>Our Whatnot highlight of the week features a selected inventory card. It is a place to take a closer look at the details behind the live-table moment.</p><h2>A monthly standout</h2><p>The monthly highlight gives another card its time in the spotlight. The featured selections are updated by Dropfolio, so check back to see what changes.</p><h2>Keep your wish list close</h2><p>Your Looking for note is a short way to share what you collect. Keep it current in <a href="/settings">Settings</a>, whether that means a favorite player, a hometown team, or a particular set.</p>`,
    },
    {
      id: 'post-reading-sports-cards', title: 'Reading a sports card: sets, parallels, and serial numbers', slug: 'reading-a-sports-card', status: 'published', published_at: '2026-11-28T15:00:00.000Z', tags: ['sports', 'guides'], authors: ['dropfolio'],
      html: `<p>The player is the starting point. The year, manufacturer, set, and card number help identify the specific card you’re looking at.</p><h2>Compare the details</h2><p>A parallel uses a different finish or variation of a card’s design. An insert belongs to a themed subset. Similar-looking cards can have different names and numbering, so compare the listing with the photos.</p><h2>Check the numbering</h2><p>A printed serial such as 37/50 identifies a copy within a numbered run. Keep the printed serial distinct from the card number in the set.</p><h2>Make your own checklist</h2><p>Write down the version you’re collecting and what details you still need to confirm. Use that checklist when browsing <a href="/drops">singles and collections</a>, and add a short version to your Looking for note.</p>`,
    },
    { id: 'post-draft-holiday', title: 'Holiday collection preview', slug: 'holiday-drop-schedule', status: 'draft', published_at: '2026-12-15T15:00:00.000Z', tags: ['drops'], authors: ['dropfolio'], html: '<p>Draft collection preview. Details will be published when ready.</p>' },
  ],
};
