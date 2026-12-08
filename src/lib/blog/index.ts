/**
 * The blog, as the pages see it. Posts currently come from the sample data in the app (src/content/blog.ts), served in
 * Ghost Content API shape. To move to Ghost, add a source that calls the Content API and return it here instead.
 */
import { BLOG } from '@/content/blog';
import { createLocalSource } from './local';
import type { BlogSource } from './types';

export const blog: BlogSource = createLocalSource(BLOG);

export { postPath, tagPath } from './local';
export type { GhostAuthor, GhostPost, GhostTag } from './types';

export const postDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
