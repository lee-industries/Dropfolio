/**
 * A BlogSource backed by data in the app (src/content/blog.ts), returning exactly what Ghost's Content API would:
 * only published posts, newest first, with excerpt, reading time, primary tag/author and pagination worked out the
 * way Ghost does.
 */
import type { BlogSource, BrowsePostsOptions, GhostAuthor, GhostPost, GhostTag } from './types';

/** A post as it's written in the app: Ghost's editable fields, with tags and authors given by slug (first = primary). */
export type LocalPost = {
  id: string;
  title: string;
  slug: string;
  html: string;
  status: 'published' | 'draft';
  published_at: string;
  updated_at?: string;
  featured?: boolean;
  custom_excerpt?: string;
  feature_image?: string;
  feature_image_alt?: string;
  feature_image_caption?: string;
  meta_title?: string;
  meta_description?: string;
  tags: string[];
  authors: string[];
};
export type LocalTag = Pick<GhostTag, 'id' | 'name' | 'slug'> & { description?: string; feature_image?: string };
export type LocalAuthor = Pick<GhostAuthor, 'id' | 'name' | 'slug'> & { bio?: string; profile_image?: string; website?: string; location?: string; twitter?: string };
export type LocalBlog = { posts: LocalPost[]; tags: LocalTag[]; authors: LocalAuthor[] };

/** The site paths blog pages live at. A Ghost post's own `url` points at the Ghost site, so pages link with these. */
export const postPath = (slug: string) => `/blog/${slug}`;
export const tagPath = (slug: string) => `/blog/tag/${slug}`;

const DEFAULT_LIMIT = 15; // Ghost's default page size

/** The post's text without markup, as Ghost uses for the plaintext excerpt and reading time. */
export function plaintext(html: string): string {
  return html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '’')
    .replace(/\s+/g, ' ').trim();
}

/** Ghost's reading time: about 275 words a minute, plus a little for each image, never under a minute. */
export function readingTime(html: string): number {
  const words = plaintext(html).split(' ').filter(Boolean).length;
  const images = (html.match(/<img\b/gi) ?? []).length;
  // Ghost counts 12s for the first image, one second less for each after, down to 3s.
  let imageSeconds = 0;
  for (let i = 0; i < images; i++) imageSeconds += Math.max(3, 12 - i);
  return Math.max(1, Math.round(words / 275 + imageSeconds / 60));
}

/** Ghost's excerpt: the custom excerpt, or the first 500 characters of the text. */
export function excerptOf(post: Pick<LocalPost, 'custom_excerpt' | 'html'>): string {
  return post.custom_excerpt?.trim() || plaintext(post.html).slice(0, 500);
}

export function createLocalSource(data: LocalBlog, now: () => Date = () => new Date()): BlogSource {
  const counts = new Map<string, number>();
  const published = () => data.posts
    .filter(p => p.status === 'published' && Date.parse(p.published_at) <= now().getTime())
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));

  const toTag = (t: LocalTag): GhostTag => ({
    id: t.id, name: t.name, slug: t.slug, description: t.description ?? null, feature_image: t.feature_image ?? null,
    visibility: t.name.startsWith('#') ? 'internal' : 'public', meta_title: null, meta_description: null, url: tagPath(t.slug),
    count: { posts: counts.get(t.slug) ?? 0 },
  });
  const toAuthor = (a: LocalAuthor): GhostAuthor => ({
    id: a.id, name: a.name, slug: a.slug, profile_image: a.profile_image ?? null, cover_image: null, bio: a.bio ?? null, website: a.website ?? null,
    location: a.location ?? null, twitter: a.twitter ?? null, facebook: null, meta_title: null, meta_description: null, url: '/blog', // no author pages yet
  });
  const pick = <T extends { slug: string }>(all: T[], slugs: string[]) => slugs.map(s => all.find(x => x.slug === s)).filter((x): x is T => Boolean(x));

  function toPost(p: LocalPost): GhostPost {
    const tags = pick(data.tags, p.tags).map(toTag);
    const authors = pick(data.authors, p.authors).map(toAuthor);
    return {
      id: p.id, uuid: `local-${p.id}`, title: p.title, slug: p.slug, html: p.html, comment_id: p.id,
      feature_image: p.feature_image ?? null, feature_image_alt: p.feature_image_alt ?? null, feature_image_caption: p.feature_image_caption ?? null,
      featured: Boolean(p.featured), visibility: 'public',
      created_at: p.published_at, updated_at: p.updated_at ?? p.published_at, published_at: p.published_at,
      custom_excerpt: p.custom_excerpt ?? null, excerpt: excerptOf(p), reading_time: readingTime(p.html),
      url: postPath(p.slug), canonical_url: null,
      og_image: null, og_title: null, og_description: null, twitter_image: null, twitter_title: null, twitter_description: null,
      meta_title: p.meta_title ?? null, meta_description: p.meta_description ?? null,
      tags, authors,
      // Ghost's primary tag is the first public tag; the primary author is the first author.
      primary_tag: tags.find(t => t.visibility === 'public') ?? null, primary_author: authors[0] ?? null,
    };
  }

  function recount() {
    counts.clear();
    for (const p of published()) for (const t of p.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
  }

  return {
    async browsePosts({ page = 1, limit = DEFAULT_LIMIT, tag, featured, excludeId }: BrowsePostsOptions = {}) {
      recount();
      const all = published().filter(p => (!tag || p.tags.includes(tag)) && (featured === undefined || Boolean(p.featured) === featured) && p.id !== excludeId);
      const size = Math.max(1, Math.min(100, Math.floor(limit)));
      const pages = Math.max(1, Math.ceil(all.length / size));
      const current = Math.max(1, Math.floor(page));
      return {
        posts: all.slice((current - 1) * size, current * size).map(toPost),
        meta: { pagination: { page: current, limit: size, pages, total: all.length, next: current < pages ? current + 1 : null, prev: current > 1 ? current - 1 : null } },
      };
    },
    async readPost(slug) {
      recount();
      const post = published().find(p => p.slug === slug);
      return post ? toPost(post) : null;
    },
    async browseTags() {
      recount();
      return data.tags.map(toTag).filter(t => t.visibility === 'public' && (t.count?.posts ?? 0) > 0);
    },
    async readTag(slug) {
      recount();
      const tag = data.tags.find(t => t.slug === slug);
      return tag ? toTag(tag) : null;
    },
  };
}
