import { PostCard } from '@/components/blog';
import { DropTile, ListingTile } from '@/components/drop-tile';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { blog, type GhostPost } from '@/lib/blog';
import { phaseOf, type Listing } from '@/lib/drops';
import { listDrops, listListings, type DropSummary } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export default async function Home() {
  let drops: DropSummary[] = [];
  let singles: Listing[] = [];
  let unavailable = '';
  const posts: GhostPost[] = (await blog.browsePosts({ limit: 3 }).catch(() => ({ posts: [] }))).posts;
  try { [drops, singles] = await Promise.all([listDrops('public'), listListings('shop')]); }
  catch (error) { unavailable = error instanceof Error ? error.message : 'The store is unavailable right now.'; console.error('Home failed', error); }

  const by = (phase: string) => drops.filter(d => phaseOf(d) === phase);
  const onSale = by('onsale');
  const mystery = by('mystery');
  const upcoming = by('upcoming');
  const recent = drops.filter(d => ['sold', 'closed'].includes(phaseOf(d))).slice(0, 6);
  const featured = (singles.some(s => s.featured) ? singles.filter(s => s.featured) : singles).slice(0, 8);

  return <>
    <SiteHeader />
    <main>
      <section className="hero">
        <p className="eyebrow">Curated Pokémon &amp; sports card drops</p>
        <h1>Take the whole set.<br /><span>Or pull a mystery.</span></h1>
        <p className="lead">Every drop is a hand-built set at one flat price for a limited time. If nobody takes it, the set is sealed into mystery pulls at one low price per card.</p>
        <div className="hero-actions">
          <a className="button" href={onSale.length ? '#sets' : mystery.length ? '#mystery' : '#how'}>{onSale.length ? 'See sets on sale' : mystery.length ? 'Pull a mystery' : 'How it works'}</a>
          {singles.length > 0 && <a className="button ghost" href="/shop">Shop singles</a>}
        </div>
      </section>

      {unavailable && <p className="notice error">{unavailable}</p>}

      <Section id="sets" title="Sets on sale" empty="No sets on sale right now. Check back soon." drops={onSale} />
      <Section id="mystery" title="Mystery pulls" empty="No mystery pulls open right now." drops={mystery} />
      {upcoming.length > 0 && <Section id="upcoming" title="Coming soon" drops={upcoming} />}

      {featured.length > 0 && <section className="drops" id="singles">
        <div className="section-head"><h2>Singles</h2><a href="/shop">Shop all {singles.length} →</a></div>
        <div className="listing-grid">{featured.map(l => <ListingTile key={l.id} listing={l} />)}</div>
      </section>}

      <section className="how" id="how">
        <h2>How a drop works</h2>
        <ol>
          <li><strong>1. A set goes on sale</strong><span>Each drop is a curated set of cards at one flat price, for a limited time.</span></li>
          <li><strong>2. Take the whole set</strong><span>The first buyer gets every card in the set.</span></li>
          <li><strong>3. Not taken? Mystery pulls</strong><span>The set is sealed into individual mystery pulls at one flat price. Pull a card, see what you got.</span></li>
          <li><strong>4. Anything left</strong><span>Pulls that go unclaimed by the end of the window go back into the collection.</span></li>
        </ol>
      </section>

      {recent.length > 0 && <Section id="recent" title="Recent drops" drops={recent} />}

      {posts.length > 0 && <section className="drops" id="blog">
        <div className="section-head"><h2>From the blog</h2><a href="/blog">All posts →</a></div>
        <div className="post-grid">{posts.map(p => <PostCard key={p.id} post={p} />)}</div>
      </section>}
    </main>
    <SiteFooter />
  </>;
}

function Section({ id, title, drops, empty }: { id: string; title: string; drops: DropSummary[]; empty?: string }) {
  return <section className="drops" id={id}>
    <h2>{title}</h2>
    {drops.length ? <div className="drop-list">{drops.map(d => <DropTile key={d.id} drop={d} />)}</div> : empty && <p className="muted empty">{empty}</p>}
  </section>;
}
