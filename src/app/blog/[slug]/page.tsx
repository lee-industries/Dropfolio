import { requireOnboardedUser } from '@/lib/server/access';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostCard, PostImage, PostMeta } from '@/components/blog';
import { SiteFooter, SiteHeader } from '@/components/site-chrome';
import { blog, postDate, tagPath } from '@/lib/blog';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireOnboardedUser();
  const post = await blog.readPost((await params).slug);
  if (!post) return { title: 'Blog' };
  const image = post.og_image ?? post.feature_image;
  return {
    title: post.meta_title ?? post.title,
    description: post.meta_description ?? post.excerpt,
    alternates: post.canonical_url ? { canonical: post.canonical_url } : undefined,
    openGraph: {
      type: 'article', title: post.og_title ?? post.title, description: post.og_description ?? post.excerpt, publishedTime: post.published_at,
      modifiedTime: post.updated_at, tags: post.tags.map(t => t.name), images: image ? [image] : undefined,
    },
  };
}

export default async function PostPage({ params }: Props) {
  await requireOnboardedUser();
  const post = await blog.readPost((await params).slug);
  if (!post) notFound();
  // Related: more from the same primary tag, else the latest posts.
  const sameTag = post.primary_tag ? (await blog.browsePosts({ tag: post.primary_tag.slug, limit: 3, excludeId: post.id })).posts : [];
  const related = sameTag.length ? sameTag : (await blog.browsePosts({ limit: 3, excludeId: post.id })).posts;
  const publicTags = post.tags.filter(t => t.visibility === 'public');

  return <>
    <SiteHeader />
    <main className="blog">
      <article className="post">
        <a className="back" href="/blog">← All posts</a>
        <header>
          <PostMeta post={post} />
          <h1>{post.title}</h1>
          {post.custom_excerpt && <p className="lead">{post.custom_excerpt}</p>}
          {post.primary_author && <p className="muted">By {post.primary_author.name}{post.updated_at > post.published_at && ` · Updated ${postDate(post.updated_at)}`}</p>}
        </header>
        {post.feature_image && <figure>
          <PostImage post={post} large />
          {post.feature_image_caption && <figcaption className="muted">{post.feature_image_caption}</figcaption>}
        </figure>}
        {/* The body is HTML from the blog's own editor (sample data now, Ghost later), so it's trusted. */}
        <div className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
        {publicTags.length > 0 && <p className="chips post-tags">{publicTags.map(t => <a key={t.id} href={tagPath(t.slug)}>{t.name}</a>)}</p>}
      </article>

      {related.length > 0 && <section className="drops">
        <h2>Keep reading</h2>
        <div className="post-grid">{related.map(p => <PostCard key={p.id} post={p} />)}</div>
      </section>}
    </main>
    <SiteFooter />
  </>;
}
