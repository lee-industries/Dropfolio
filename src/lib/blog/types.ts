/**
 * Blog data in the shape of the Ghost Content API (https://ghost.org/docs/content-api/), so the pages that read it
 * won't change when posts come from a real Ghost site instead of the sample data in `src/content/blog.ts`.
 *
 * Field names are Ghost's (snake_case) on purpose. Only the fields Dropfolio uses are listed; Ghost returns more.
 */

/** `GET /ghost/api/content/authors/` */
export type GhostAuthor = {
  id: string;
  name: string;
  slug: string;
  profile_image: string | null;
  cover_image: string | null;
  bio: string | null;
  website: string | null;
  location: string | null;
  twitter: string | null;
  facebook: string | null;
  meta_title: string | null;
  meta_description: string | null;
  url: string;
};

/** `GET /ghost/api/content/tags/`. Internal tags (names starting with #) have visibility 'internal' and aren't shown. */
export type GhostTag = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  feature_image: string | null;
  visibility: 'public' | 'internal';
  meta_title: string | null;
  meta_description: string | null;
  url: string;
  /** Present with `include=count.posts`. */
  count?: { posts: number };
};

/** `GET /ghost/api/content/posts/?include=tags,authors` */
export type GhostPost = {
  id: string;
  uuid: string;
  title: string;
  slug: string;
  /** The rendered post body. Comes from the blog's own editor, so it's trusted and rendered as-is. */
  html: string;
  comment_id: string;
  feature_image: string | null;
  feature_image_alt: string | null;
  feature_image_caption: string | null;
  featured: boolean;
  visibility: 'public' | 'members' | 'paid' | 'tiers';
  created_at: string;
  updated_at: string;
  published_at: string;
  custom_excerpt: string | null;
  /** The custom excerpt, or the start of the post's text. */
  excerpt: string;
  /** Minutes. */
  reading_time: number;
  url: string;
  canonical_url: string | null;
  og_image: string | null;
  og_title: string | null;
  og_description: string | null;
  twitter_image: string | null;
  twitter_title: string | null;
  twitter_description: string | null;
  meta_title: string | null;
  meta_description: string | null;
  tags: GhostTag[];
  authors: GhostAuthor[];
  primary_tag: GhostTag | null;
  primary_author: GhostAuthor | null;
};

/** Ghost's `meta.pagination` on every browse response. */
export type GhostPagination = { page: number; limit: number; pages: number; total: number; next: number | null; prev: number | null };
export type GhostBrowse<K extends string, T> = { [key in K]: T[] } & { meta: { pagination: GhostPagination } };

export type BrowsePostsOptions = {
  page?: number;
  limit?: number;
  /** Only posts with this tag (Ghost: `filter=tag:<slug>`). */
  tag?: string;
  /** Only featured posts (Ghost: `filter=featured:true`). */
  featured?: boolean;
  /** Leave this post out (Ghost: `filter=id:-<id>`), e.g. for "related posts". */
  excludeId?: string;
};

/**
 * Where blog posts come from. The sample data implements it now; a Ghost Content API client can implement the same
 * calls later (`posts.browse`, `posts.read({ slug })`, `tags.browse`, `tags.read({ slug })`).
 */
export interface BlogSource {
  browsePosts(options?: BrowsePostsOptions): Promise<GhostBrowse<'posts', GhostPost>>;
  readPost(slug: string): Promise<GhostPost | null>;
  browseTags(): Promise<GhostTag[]>;
  readTag(slug: string): Promise<GhostTag | null>;
}
