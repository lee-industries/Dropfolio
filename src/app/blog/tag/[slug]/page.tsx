import { requireOnboardedUser } from '@/lib/server/access';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Pagination, PostCard, TagChips } from '@/components/blog';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { blog, tagPath } from '@/lib/blog';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireOnboardedUser();
  const tag = await blog.readTag((await params).slug);
  return { title: tag ? tag.meta_title ?? `${tag.name} · Blog` : 'Blog', description: tag?.meta_description ?? tag?.description ?? undefined };
}

export default async function TagPage({ params, searchParams }: Props) {
  await requireOnboardedUser();
  const { slug } = await params;
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const tag = await blog.readTag(slug);
  if (!tag || tag.visibility !== 'public') notFound();
  const [{ posts, meta }, tags] = await Promise.all([blog.browsePosts({ tag: slug, page, limit: 9 }), blog.browseTags()]);

  return <>
    <SiteHeader />
    <main className="blog">
      <a className="back" href="/blog">← All posts</a>
      <div className="section-head">
        <div><p className="eyebrow">Topic</p><h1>{tag.name}</h1>{tag.description && <p className="muted">{tag.description}</p>}</div>
        <TagChips tags={tags} current={slug} />
      </div>
      {posts.length ? <div className="post-grid">{posts.map(p => <PostCard key={p.id} post={p} />)}</div> : <p className="muted empty">No posts on this topic yet.</p>}
      <Pagination base={tagPath(slug)} page={meta.pagination.page} pages={meta.pagination.pages} />
    </main>
    <SiteFooter />
  </>;
}
