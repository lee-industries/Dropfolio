import { requireOnboardedUser } from '@/lib/server/access';
import type { Metadata } from 'next';
import { Pagination, PostCard, TagChips } from '@/components/blog';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { blog } from '@/lib/blog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Blog', description: 'Collecting guides, drop news and how Dropfolio works.' };

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireOnboardedUser();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const [{ posts, meta }, tags] = await Promise.all([blog.browsePosts({ page, limit: 9 }), blog.browseTags()]);
  // The newest featured post leads the first page.
  const lead = page === 1 ? (posts.find(p => p.featured) ?? posts[0]) : undefined;
  const rest = posts.filter(p => p !== lead);

  return <>
    <SiteHeader />
    <main className="blog">
      <div className="section-head">
        <div><p className="eyebrow">The Dropfolio blog</p><h1>Guides &amp; drop news</h1></div>
        <TagChips tags={tags} />
      </div>
      {lead && <PostCard post={lead} lead />}
      {rest.length > 0 && <div className="post-grid">{rest.map(p => <PostCard key={p.id} post={p} />)}</div>}
      {!posts.length && <p className="muted empty">No posts yet. Check back soon.</p>}
      <Pagination base="/blog" page={meta.pagination.page} pages={meta.pagination.pages} />
    </main>
    <SiteFooter />
  </>;
}
