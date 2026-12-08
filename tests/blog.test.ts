import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLOG } from '../src/content/blog';
import { createLocalSource, excerptOf, plaintext, readingTime, type LocalBlog } from '../src/lib/blog/local';

const NOW = () => new Date('2026-11-30T12:00:00Z');
const post = (n: number, extra: Partial<LocalBlog['posts'][number]> = {}): LocalBlog['posts'][number] => ({
  id: `p${n}`, title: `Post ${n}`, slug: `post-${n}`, html: `<p>Body ${n}</p>`, status: 'published',
  published_at: new Date(Date.UTC(2026, 10, n)).toISOString(), tags: n % 2 ? ['odd', '#internal'] : ['even'], authors: ['a'], ...extra,
});
const data: LocalBlog = {
  authors: [{ id: 'a', name: 'Author', slug: 'a' }],
  tags: [{ id: 't1', name: 'Odd', slug: 'odd' }, { id: 't2', name: 'Even', slug: 'even' }, { id: 't3', name: '#internal', slug: '#internal' }, { id: 't4', name: 'Unused', slug: 'unused' }],
  posts: [...[1, 2, 3, 4, 5].map(n => post(n)), post(6, { status: 'draft' }), post(7, { published_at: '2026-12-25T00:00:00Z' })],
};

test('browsing returns published posts newest first, with Ghost pagination meta', async () => {
  const blog = createLocalSource(data, NOW);
  const first = await blog.browsePosts({ limit: 2 });
  assert.deepEqual(first.posts.map(p => p.slug), ['post-5', 'post-4'], 'drafts and scheduled posts are left out');
  assert.deepEqual(first.meta.pagination, { page: 1, limit: 2, pages: 3, total: 5, next: 2, prev: null });
  const last = await blog.browsePosts({ limit: 2, page: 3 });
  assert.deepEqual(last.posts.map(p => p.slug), ['post-1']);
  assert.deepEqual(last.meta.pagination, { page: 3, limit: 2, pages: 3, total: 5, next: null, prev: 2 });
  assert.deepEqual((await blog.browsePosts({ tag: 'even' })).posts.map(p => p.slug), ['post-4', 'post-2']);
  assert.deepEqual((await blog.browsePosts({ tag: 'even', excludeId: 'p4' })).posts.map(p => p.slug), ['post-2']);
});

test('a post has Ghost fields: primary tag (first public), primary author, excerpt, reading time', async () => {
  const blog = createLocalSource(data, NOW);
  const p = (await blog.readPost('post-3'))!;
  assert.equal(p.primary_tag?.slug, 'odd');
  assert.equal(p.tags.find(t => t.slug === '#internal')?.visibility, 'internal');
  assert.equal(p.primary_author?.name, 'Author');
  assert.equal(p.excerpt, 'Body 3');
  assert.equal(p.reading_time, 1);
  assert.equal(p.url, '/blog/post-3');
  assert.equal(await blog.readPost('post-6'), null, 'drafts can\'t be read');
  assert.equal(await blog.readPost('nope'), null);
});

test('tags list only public tags that have posts, with post counts', async () => {
  const blog = createLocalSource(data, NOW);
  assert.deepEqual((await blog.browseTags()).map(t => [t.slug, t.count?.posts]), [['odd', 3], ['even', 2]]);
  assert.equal((await blog.readTag('unused'))?.name, 'Unused');
});

test('excerpts and reading time are worked out from the HTML like Ghost does', () => {
  assert.equal(plaintext('<h2>Hi</h2><p>A &amp; B&nbsp;<em>c</em></p><script>x()</script>'), 'Hi A & B c');
  assert.equal(excerptOf({ html: '<p>Text</p>', custom_excerpt: '  Custom ' }), 'Custom');
  assert.equal(excerptOf({ html: `<p>${'x'.repeat(600)}</p>` }).length, 500);
  assert.equal(readingTime(`<p>${'word '.repeat(1100)}</p>`), 4);
  assert.equal(readingTime(`<p>${'word '.repeat(275)}</p>${'<img src="a.jpg">'.repeat(10)}`), 2, 'images add time');
});

test('the sample blog is complete: every tag and author it references exists, slugs are unique', async () => {
  const slugs = new Set(BLOG.posts.map(p => p.slug));
  assert.equal(slugs.size, BLOG.posts.length);
  for (const p of BLOG.posts) {
    for (const t of p.tags) assert.ok(BLOG.tags.some(x => x.slug === t), `${p.slug}: unknown tag ${t}`);
    for (const a of p.authors) assert.ok(BLOG.authors.some(x => x.slug === a), `${p.slug}: unknown author ${a}`);
    assert.match(p.slug, /^[a-z0-9-]+$/);
  }
  const live = await createLocalSource(BLOG, NOW).browsePosts();
  assert.ok(live.posts.length >= 4 && live.posts.some(p => p.featured));
});
