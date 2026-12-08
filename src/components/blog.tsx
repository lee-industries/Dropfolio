import { postDate, postPath, tagPath, type GhostPost, type GhostTag } from '@/lib/blog';

/** A post's feature image, or a branded panel with its primary tag when it has none. */
export function PostImage({ post, large = false }: { post: GhostPost; large?: boolean }) {
  return <div className={`post-image${large ? ' large' : ''}`}>
    {post.feature_image
      ? <img src={post.feature_image} alt={post.feature_image_alt ?? ''} loading={large ? 'eager' : 'lazy'} />
      : <span aria-hidden="true">{post.primary_tag?.name ?? 'Dropfolio'}</span>}
  </div>;
}

export function PostMeta({ post }: { post: GhostPost }) {
  return <p className="post-meta">
    {post.primary_tag && <><a href={tagPath(post.primary_tag.slug)}>{post.primary_tag.name}</a> · </>}
    <time dateTime={post.published_at}>{postDate(post.published_at)}</time> · {post.reading_time} min read
  </p>;
}

/** A post in a list. `lead` is the large version at the top of the blog. */
export function PostCard({ post, lead = false }: { post: GhostPost; lead?: boolean }) {
  return <article className={`post-card${lead ? ' lead' : ''}`}>
    <a href={postPath(post.slug)} tabIndex={-1} aria-hidden="true"><PostImage post={post} large={lead} /></a>
    <div>
      <PostMeta post={post} />
      <h3><a href={postPath(post.slug)}>{post.title}</a></h3>
      <p className="muted">{post.excerpt}</p>
    </div>
  </article>;
}

export function TagChips({ tags, current }: { tags: GhostTag[]; current?: string }) {
  return <nav className="chips" aria-label="Topics">
    <a href="/blog" aria-current={!current ? 'page' : undefined}>All</a>
    {tags.map(t => <a key={t.id} href={tagPath(t.slug)} aria-current={current === t.slug ? 'page' : undefined}>{t.name}</a>)}
  </nav>;
}

/** Older/newer links from Ghost's pagination meta. */
export function Pagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => (n === 1 ? base : `${base}?page=${n}`);
  return <nav className="pagination" aria-label="Pages">
    {page > 1 ? <a href={href(page - 1)}>← Newer</a> : <span />}
    <span className="muted">Page {page} of {pages}</span>
    {page < pages ? <a href={href(page + 1)}>Older →</a> : <span />}
  </nav>;
}
