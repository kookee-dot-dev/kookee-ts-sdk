# @kookee/sdk

Official TypeScript SDK for [Kookee](https://kookee.dev) - the headless CMS for your blog, changelog, and help center.

## Features

- **Lightweight** - Small minified footprint (ESM), no bloat
- **Zero dependencies** - Uses native `fetch`, nothing else
- **TypeScript-first** - Full type definitions out of the box
- **Tree-shakeable** - Import only what you need
- **Cancellable** - Every read method accepts an `AbortSignal`
- **Works anywhere** - ESM, CommonJS, or a plain `<script>` tag
- **Open source** - [MIT licensed](https://github.com/kookee-dot-dev/kookee-ts-sdk)

## Installation

```bash
npm install @kookee/sdk
# or
pnpm add @kookee/sdk
# or
yarn add @kookee/sdk
```

### Script tag

For a plain HTML page with no build step, load the browser bundle. `Kookee` becomes
available as a global:

```html
<script src="https://kookee.dev/sdk/latest.js"></script>
<script>
  const kookee = new Kookee({ apiKey: 'your-api-key' });

  kookee.blog.list({ limit: 5 }).then((posts) => {
    console.log(posts.data);
  });
</script>
```

## Quick Start

```typescript
import { Kookee } from '@kookee/sdk';

const kookee = new Kookee({
  apiKey: 'your-api-key',
});

// Fetch blog posts
const posts = await kookee.blog.list({ limit: 10 });

// Get a single post by slug
const post = await kookee.blog.getBySlug('hello-world');
```

## Configuration

```typescript
const kookee = new Kookee({
  apiKey: 'your-api-key',
  // Optional. Defaults to https://api.kookee.dev
  baseUrl: 'https://api.kookee.dev',
  // Optional. Abort any request that takes longer than this, with a `TimeoutError`. Node's fetch
  // has no deadline of its own, so a server-side caller waits indefinitely without it. Chat
  // answers (`help.chat`, `help.chatStream`) are exempt.
  timeoutMs: 10_000,
  // Optional. Your entries' paths on your site, so links between entries arrive resolved.
  getPath,
});
```

`projectId` can take the place of `apiKey`, but only while the project's hosted portal is
enabled: without the portal, the API refuses a request that carries only a project id with 403
`PORTAL_NOT_ENABLED`. A key used in the browser is visible to every visitor, which it is built
for; restrict it to your domains with the project's allowed origins.

### Entry links

An entry body can link to another entry by its id rather than its URL, so the link survives a
changed slug or a translation. The API sends such a link with no `href`
(`<a data-entry-id="…">`, or `[text](entry:<id>)` in markdown) and lists its target in the
response's [`links`](#list-vs-detail-responses). Give the client `getPath`, the same function
the [SEO](#seo) builders take, and bodies arrive resolved:

```typescript
const kookee = new Kookee({ apiKey: 'your-api-key', getPath });

const article = await kookee.help.getBySlug('refunds');
// article.contentHtml: … <a href="/help/billing/invoices" data-entry-id="…">invoices</a> …
```

- `contentHtml`, `excerptHtml` and `contentMarkdown` from `entries` and every typed module
  (list rows' `excerptHtml` included), and `markdown` from `entries.export()`, are resolved.
- A link gets the path `getPath` returns for its target. When that is `null`, say for a
  translation your site has no page for, it gets the path of the target's default-locale
  version (`links[id].fallback`). The anchor keeps `data-entry-id`.
- A link with no path (its target is unpublished or gone, or `getPath` returns `null` for both)
  becomes `<span data-entry-id="…">` around its text; in markdown, `[text](entry:<id>)` becomes
  `text`.
- `help.search()` results are not resolved.
- Without `getPath`, bodies come exactly as the API sent them. `@kookee/react`'s stylesheet shows
  a link without an `href` as text.

For bodies the client did not fetch, `resolveEntryLinks(html, links, getPath)` and
`resolveEntryLinksInMarkdown(markdown, links, getPath)` do the same. Resolving twice changes
nothing.

## Project

```typescript
const project = await kookee.project.get();
// { name: 'Lumen', defaultLocale: 'en', portalUrl: 'https://lumen.kookee.dev', widgetConfigured: true }
```

`defaultLocale` is the language content reads answer in when they send no `locale`.
`portalUrl` is `null` while the project's hosted portal is off, and `widgetConfigured` says
whether the project saved its widget settings in the dashboard. Each call is one API request.

## Blog

```typescript
// List posts with pagination
const posts = await kookee.blog.list({ page: 1, limit: 10 });

// Filter by tag slugs
const taggedPosts = await kookee.blog.list({ tags: ['news'] });

// Filter by category slug
const releasePosts = await kookee.blog.list({ category: 'releases' });

// Search posts
const searchResults = await kookee.blog.list({ search: 'tutorial' });

// Get single post by slug
const post = await kookee.blog.getBySlug('my-post');

// Get single post by ID
const postById = await kookee.blog.getById('post-uuid');

// Get all tags with post counts
const tags = await kookee.blog.getTags();

// List categories with post counts, in the project's default locale unless you pass one
const categories = await kookee.blog.categories({ locale: 'de' });

// Get comments on a post
const comments = await kookee.blog.getComments('post-id', { page: 1, limit: 20 });

// React to a post
await kookee.blog.react('post-id', { reactionType: 'heart', action: 'add' });

// Get translations
const translationsBySlug = await kookee.blog.getTranslationsBySlug('my-post');
const translationsById = await kookee.blog.getTranslationsById('post-uuid');
```

## Help Center

```typescript
// List categories, in the project's default locale unless you pass one
const categories = await kookee.help.categories();

// List articles with pagination
const articles = await kookee.help.list({ page: 1, limit: 10 });

// Filter by category slug. Articles come in the order the team set, newest first until a member
// drags one.
const categoryArticles = await kookee.help.list({ category: 'getting-started' });

// Semantic search — results include a matched text snippet and its similarity when available
const results = await kookee.help.search({ query: 'how to reset password', limit: 5 });
for (const result of results) {
  // Both are null when the server fell back to text search, which orders by date.
  console.log(result.title, result.matchedChunk, result.score);
}

// Get single article
const article = await kookee.help.getBySlug('getting-started');
const articleById = await kookee.help.getById('article-uuid');

// Get article translations
const translationsBySlug = await kookee.help.getTranslationsBySlug('getting-started');
const translationsById = await kookee.help.getTranslationsById('article-uuid');

// Get comments on an article
const comments = await kookee.help.getComments('article-id', { page: 1, limit: 20 });

// React to an article
await kookee.help.react('article-id', { reactionType: 'heart', action: 'add' });

// AI-powered chat
const response = await kookee.help.chat({
  messages: [{ role: 'user', content: 'How do I reset my password?' }],
  sessionId: 'optional-session-id', // maintain conversation context across calls
});

// Streaming chat
for await (const chunk of kookee.help.chatStream({ messages })) {
  if (chunk.type === 'delta') console.log(chunk.content);
  if (chunk.type === 'truncated') console.log('Stopped early:', chunk.reason);
  if (chunk.type === 'sources') console.log('Sources:', chunk.sources);
  if (chunk.type === 'done') console.log('Stream finished');
  if (chunk.type === 'error') console.error(chunk.message);
}
```

`visitor` (on both `chat()` and the stream) labels the conversation in the Kookee dashboard with
who is chatting:

```typescript
await kookee.help.chat({
  messages,
  sessionId,
  visitor: { id: 'u-1', email: 'alice@example.com', name: 'Alice' },
});
```

All three fields are optional and capped at 250 characters. The identity is **not verified** — it
is a label your application asserts, so never use it to gate anything — and it is not sent to the
model; put whatever the assistant should know in `appContext`. It is stored with the conversation,
which Kookee keeps for 90 days.

`sources` (on both `chat()` and the stream) lists the articles the answer actually cites, in the
order it cites them — not every article the assistant's searches turned up. An answer that cites
nothing carries an empty list. Each source carries `consulted`: `true` when the answer was built on
that article's text (a search hit or a `get_entry`), `false` when it was merely linked out of a
listing, as every entry of a "list all articles" answer is. Show a "Sources" row for the consulted
ones; keep the whole list for resolving inline citations. A missing `consulted` (servers before
1.6.2) should be read as `true`. Each source also carries its entry `type`: `help_article`, or
`faq` for a [FAQ item](#faq), which has no page of its own, so link it to the page that shows
the FAQ or open it with `entries.getById`. Servers before 1.21.0 send no `type`.

## Server-side retrieval

Giving your own assistant access to your help center: search, read one article, answer from it.
This is the one recipe that is not about rendering a page, so it reads a little differently from
the rest of this README.

```typescript
const kookee = new Kookee({ apiKey: process.env.KOOKEE_API_KEY, timeoutMs: 10_000 });

async function contextFor(query: string): Promise<string | null> {
  // 1. Find candidates. `includeChatbotOnly` also searches articles you wrote for an assistant
  //    rather than for the help center.
  const hits = await kookee.help.search({ query, limit: 5, includeChatbotOnly: true });

  // `score` is the cosine similarity of the best matching passage. `null` means the server fell
  // back to text search, whose hits are ordered by publication date — do not threshold those.
  const [best] = hits.filter((hit) => hit.score === null || hit.score > 0.5);
  if (!best) return null;

  // 2. Read it as Markdown rather than HTML: fewer tokens, and no tag soup. By id, because an
  //    entry's slug is nullable.
  const article = await kookee.help.getById(best.id, { markdown: true, includeChatbotOnly: true });

  // 3. Truncate before it reaches a model.
  return (article.contentMarkdown ?? '').slice(0, 8_000);
}
```

**`chatbot_only` is unlisted, not secret.** Those articles never appear in listings, sitemaps or
`llms.txt`, and the opt-in above is what lets an assistant holding your key read what the built-in
chat already reads for any visitor who asks.

**Link only what has a page.** Every search hit and detail read carries `visibility`. A
`chatbot_only` article has no page on your site, so let the assistant quote it but not link it:

```typescript
function articleUrl(entry: HelpSearchResult | HelpArticleDetail): string | null {
  if (entry.visibility !== 'public' || !entry.slug || !entry.category) return null;
  return `https://example.com/help/${entry.category.slug}/${entry.slug}`;
}
```

A public article can still lack a slug or a category, so check all three, as Kookee's own help
center does.

**Every call is metered.** A search and a read are one API request each, counted against your
account's monthly quota — shared by all of that account's projects — and against the project's
per-minute rate limit. An assistant answering a question therefore spends two or three requests,
which is what you will hit first; the numbers for your plan are on the dashboard. Exceeding either
throws a `KookeeApiError` with status 429 and the code `MONTHLY_API_LIMIT_EXCEEDED` or
`RATE_LIMIT_EXCEEDED`.

A `standard` key grants everything under `/v1`, including chat, so keep it server-side.

## Changelog

```typescript
// List entries
const entries = await kookee.changelog.list({ page: 1, limit: 10 });

// Search entries
const results = await kookee.changelog.list({ search: 'authentication' });

// Filter by system field keys (e.g. changelog type)
const features = await kookee.changelog.list({ filter: { changelogType: 'feature' } });

// Get single entry
const entry = await kookee.changelog.getBySlug('v1-0-0');
const entryById = await kookee.changelog.getById('entry-uuid');

// Get translations
const translationsBySlug = await kookee.changelog.getTranslationsBySlug('v1-0-0');
const translationsById = await kookee.changelog.getTranslationsById('entry-uuid');

// Get comments on an entry
const comments = await kookee.changelog.getComments('entry-id', { page: 1, limit: 20 });

// React to an entry
await kookee.changelog.react('entry-id', { reactionType: 'fire', action: 'add' });
```

## Announcements

```typescript
// List announcements
const announcements = await kookee.announcements.list({ page: 1, limit: 10 });

// Get single announcement
const announcement = await kookee.announcements.getById('announcement-uuid');

// Get translations
const translations = await kookee.announcements.getTranslationsById('announcement-uuid');

// Get comments on an announcement
const comments = await kookee.announcements.getComments('announcement-id', { page: 1, limit: 20 });
```

`@kookee/react/announcements` renders them as a pill, a list and the full announcement
(`AnnouncementPill`, `AnnouncementList`, `AnnouncementArticle`), with the visitor's dismissals
kept by `useDismissedAnnouncements`; see the `@kookee/react` README.

## FAQ

A FAQ item's question is its `title` and its answer is its body. Items sit in categories, and a
list comes in the order the team set in the dashboard. Unlike other lists, a FAQ list carries
each answer: `contentHtml`, `contentText` and the `links` of its entry links, which a client
created with [`getPath`](#entry-links) has already resolved.

```typescript
// The items of one category, named by its slug in the project's default locale
const faq = await kookee.faq.list({ category: 'pricing', locale: 'de', limit: 50 });

// The categories, and one item
const categories = await kookee.faq.categories({ locale: 'de' });
const item = await kookee.faq.getById('faq-item-uuid', { locale: 'de' });
```

`category` finds the category by its default-locale slug in every locale, so a page names its
category once in code. A FAQ item has no page of its own: its `slug` is `null`, and the
sitemap, feed and `llms.txt` builders leave it out. `getFaqJsonLd` turns the items into
[FAQPage markup](#faq-markup), and `@kookee/react/faq` renders them with `FaqList`.

## Pages

```typescript
// List pages
const pages = await kookee.pages.list({ page: 1, limit: 10 });

// Search pages
const results = await kookee.pages.list({ search: 'privacy' });

// Get single page
const page = await kookee.pages.getBySlug('privacy-policy');
const pageById = await kookee.pages.getById('page-uuid');

// Get translations
const translationsBySlug = await kookee.pages.getTranslationsBySlug('privacy-policy');
const translationsById = await kookee.pages.getTranslationsById('page-uuid');

// Get comments on a page
const comments = await kookee.pages.getComments('page-id', { page: 1, limit: 20 });
```

## Entries (Generic)

The `entries` module provides low-level access to all entry types through a unified API:

```typescript
// List entries by type
const blogPosts = await kookee.entries.list({ type: 'blog', page: 1, limit: 10 });
const articles = await kookee.entries.list({ type: 'help_article', category: 'getting-started' });

// Filter by system field keys
const features = await kookee.entries.list({ type: 'changelog', filter: { changelogType: 'feature' } });

// Get entry by slug or ID
const entry = await kookee.entries.getBySlug('my-post', { type: 'blog' });
const entryById = await kookee.entries.getById('entry-uuid');

// Get translations
const translationsBySlug = await kookee.entries.getTranslationsBySlug('my-post');
const translationsById = await kookee.entries.getTranslationsById('entry-uuid');
// Narrow the lookup when several types, or entries in several locales, share the slug
const blogTranslations = await kookee.entries.getTranslationsBySlug('my-post', { type: 'blog', locale: 'en' });

// Get comments
const comments = await kookee.entries.getComments('entry-id', { page: 1, limit: 20 });

// React to any entry
await kookee.entries.react('entry-id', { reactionType: 'heart', action: 'add' });

// Get tags or categories for a type
const tags = await kookee.entries.getTags('blog');
const categories = await kookee.entries.getCategories('help_article');

// Every published entry as slim rows (for sitemaps, feeds, llms.txt) — see "SEO"
const rows = await kookee.entries.export({ type: ['blog', 'help_article'] });
```

## SEO

Kookee content lives on **your** domain, so the SEO files live there too. The SDK gives you the
data and pure builder functions; you mount a route. Everything takes one thing you write — a
`getPath` function from an entry to its path on your site (`null` = no page):

```typescript
import type { GetPath } from '@kookee/sdk';

export const getPath: GetPath = (entry) => {
  switch (entry.type) {
    case 'blog':
      return entry.slug ? `/blog/${entry.slug}` : null;
    case 'changelog':
      return entry.slug ? `/changelog/${entry.slug}` : null;
    case 'help_article':
      return entry.slug && entry.category ? `/help/${entry.category.slug}/${entry.slug}` : null;
    default:
      return null;
  }
};
```

`entries.export()` returns every locale. A `getPath` that ignores `entry.locale`, like the one
above, would list each translation at its original's URL in the sitemap and `llms.txt`, so a
site with pages in its default locale only keeps the rows in that locale first:

```typescript
const { defaultLocale } = await kookee.project.get();
const rows = (await kookee.entries.export()).filter((row) => row.locale === defaultLocale);
```

A site with pages per locale returns a prefixed path for the other locales instead
(`/de/blog/{slug}`). Feeds built from list reads need neither, since a read that sends no
`locale` holds the default locale only. The same goes for the client's own `getPath` for
[entry links](#entry-links): such a read gets its link targets in the default locale too.

### Page metadata

`getEntrySeo` turns an entry into the facts a `<head>` needs. The description falls back
`metaDescription → excerptText (160 chars) → title`; `type` is `article` for blog and changelog
entries; the JSON-LD's `inLanguage` is the entry's locale. Pass the translations map to get
`hreflang` alternates, each built with its translation's own category, and `defaultLocale` to
add an `x-default` alternate, last, pointing at the translation in your default locale (none
when the entry has no translation in it).

```typescript
import { getEntrySeo } from '@kookee/sdk';

const post = await kookee.blog.getBySlug(slug);
const translations = await kookee.blog.getTranslationsBySlug(slug);
const seo = getEntrySeo(post, {
  baseUrl: 'https://example.com',
  getPath,
  siteName: 'Example',
  translations,
  defaultLocale: 'en',
});
// seo.title, seo.description, seo.canonical, seo.image, seo.type, seo.publishedAt,
// seo.updatedAt, seo.alternates ([{ hreflang, href }]), seo.jsonLd (schema.org Article)
```

Next.js `generateMetadata`:

```typescript
export async function generateMetadata({ params }): Promise<Metadata> {
  const post = await kookee.blog.getBySlug(params.slug);
  const seo = getEntrySeo(post, { baseUrl: SITE_URL, getPath, siteName: 'Example' });
  return {
    title: seo.title,
    description: seo.description,
    alternates: {
      canonical: seo.canonical ?? undefined,
      languages: Object.fromEntries(seo.alternates.map((a) => [a.hreflang, a.href])),
    },
    openGraph: {
      type: seo.type,
      title: seo.title,
      description: seo.description,
      url: seo.canonical ?? undefined,
      images: seo.image ? [seo.image] : undefined,
      publishedTime: seo.publishedAt ?? undefined,
      modifiedTime: seo.updatedAt,
    },
    twitter: { card: seo.image ? 'summary_large_image' : 'summary' },
  };
}

// In the page component. Use serializeJsonLd (from '@kookee/sdk'), never plain JSON.stringify:
// a `</script>` in a title would close the tag and run whatever the title says next.
// <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(seo.jsonLd) }} />
```

### Sitemap

```typescript
import { buildSitemap } from '@kookee/sdk';

// app/sitemap.xml/route.ts (Next.js) — or any server route
export async function GET() {
  const entries = await kookee.entries.export();
  const xml = buildSitemap(entries, { baseUrl: SITE_URL, getPath, extraUrls: ['/', '/pricing'] });
  return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
```

`buildSitemap` emits `<loc>` and `<lastmod>` (from `updatedAt`) per entry. The sitemap protocol
caps one file at 50,000 URLs / 50 MB; split into a sitemap index yourself beyond that.

### RSS

```typescript
import { buildFeed } from '@kookee/sdk';

const posts = await kookee.blog.list({ limit: 50 });
const xml = buildFeed(posts.data, {
  baseUrl: SITE_URL,
  getPath,
  title: 'Example Blog',
  description: 'Latest posts',
  feedPath: '/rss.xml',
});
```

### llms.txt

`entries.export()` returns each entry's `markdown` body when asked, so `llms-full.txt` costs one
call:

```typescript
import { buildLlmsTxt } from '@kookee/sdk';

const entries = await kookee.entries.export({ type: ['help_article', 'blog'], markdown: true });
const index = buildLlmsTxt(entries, { baseUrl: SITE_URL, getPath, siteName: 'Example', description: 'Docs and blog' });
const full = buildLlmsTxt(entries, { baseUrl: SITE_URL, getPath, siteName: 'Example', full: true });
```

TanStack Start server route (the same shape works for every file above):

```typescript
export const Route = createFileRoute('/llms.txt')({
  server: {
    handlers: {
      GET: async () => {
        const entries = await kookee.entries.export({ type: ['help_article'] });
        return new Response(buildLlmsTxt(entries, { baseUrl: SITE_URL, getPath, siteName: 'Example' }), {
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      },
    },
  },
});
```

For JSON-LD in TanStack use the `{ 'script:ld+json': seo.jsonLd }` meta descriptor (the router
escapes it); `head().scripts` is injected unescaped.

### FAQ markup

`getFaqJsonLd(items)` returns a schema.org `FAQPage` for the [FAQ items](#faq) a page shows, in
their order: one `Question` per item, named by its title, with its `contentText` as the
`acceptedAnswer`. It leaves out an item with an empty question or answer, and returns `null`
when no item is left. Google shows FAQ rich results only for well-known government and health
sites, but the markup still tells search engines and AI assistants what the page answers.

```typescript
import { getFaqJsonLd, serializeJsonLd } from '@kookee/sdk';

const faq = await kookee.faq.list({ category: 'pricing' });
const faqJsonLd = getFaqJsonLd(faq.data);
// {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd) }} />}
```

## Feedback

The SDK reads the feedback board, and lets a visitor vote with no sign-in. Posting to the board and commenting happen in the hosted portal, where visitors sign in. A visitor can also send a message for review with `widget.sendFeedback` (see [Widget](#widget)); it never becomes a post on its own.

```typescript
// Get kanban columns (for roadmap rendering)
const columns = await kookee.feedback.getColumns();

// List feedback posts
const posts = await kookee.feedback.list({ page: 1, limit: 10 });

// Filter by column type: 'open' | 'closed'
const openPosts = await kookee.feedback.list({ columnType: 'open' });

// Filter by specific column
const planned = await kookee.feedback.list({ columnId: 'column-uuid' });

// Filter by category: 'feature' | 'improvement' | 'bug' | 'other'
const bugs = await kookee.feedback.list({ category: 'bug' });

// Sort options: 'newest' | 'top' | 'trending'
const trending = await kookee.feedback.list({ sort: 'trending' });

// Search posts
const results = await kookee.feedback.list({ search: 'dark mode' });

// Get single post
const post = await kookee.feedback.getById('post-uuid');

// Get comments on a post
const comments = await kookee.feedback.getComments('post-uuid', { page: 1, limit: 20 });

// Get top contributors
const contributors = await kookee.feedback.getTopContributors({ limit: 10 });

// Cast a visitor's vote: one per post for each visitorId. `downvote` withdraws it.
const { voteCount, voted } = await kookee.feedback.vote('post-uuid', { visitorId: 'visitor-id', action: 'upvote' });

// The posts a visitor voted for, newest vote first (at most 1,000)
const { postIds } = await kookee.feedback.getVisitorVotes('visitor-id');
```

Nothing verifies `visitorId`, and anyone who knows it can read and remove that visitor's votes. Pass a random id, or an opaque one from your own accounts, not an email or a public user id. Only published posts take votes.

### Feedback comment shape

Feedback comments carry rich Tiptap content + a pre-rendered HTML string + optional file attachments.

```typescript
interface FeedbackComment {
  id: string;
  content: JSONContent; // Tiptap JSON document — use this when you need to re-render
  contentHtml: string; // pre-rendered HTML — fastest path for display
  attachments: FeedbackCommentAttachment[];
  isOfficial: boolean;
  createdAt: string;
  updatedAt: string;
  author: FeedbackAuthor;
}

interface FeedbackCommentAttachment {
  id: string;
  fileId: string;
  file: EntryCommentAttachmentFile;
  createdAt: string;
}
```

The simplest render path is `contentHtml`:

```tsx
const comments = await kookee.feedback.getComments('post-id');

return comments.data.map((comment) => (
  <div key={comment.id} className="kookee-entry-content" dangerouslySetInnerHTML={{ __html: comment.contentHtml }} />
));
```

The `kookee-entry-content` class is what `styles/content.css` is scoped to, so code blocks and
file chips in a comment are styled like those in an entry.

## Config

```typescript
// Get a single config value
const config = await kookee.config.getByKey('feature_flags');

// Get multiple config values
const configs = await kookee.config.list({ keys: ['feature_flags', 'theme'] });
```

## Status

The project's status page, to show it on your own site. The hosted portal shows the same page
at `https://{slug}.kookee.dev/status` once its Status module is on.

```typescript
const status = await kookee.status.get();

status.indicator; // 'operational' | 'minor' | 'major' | 'maintenance', for the page's banner
status.components; // [{ id, name, description, status, uptime, days }], in the page's order
status.activeIncidents; // open incidents, newest first, each with its latestUpdate
status.maintenanceInProgress; // maintenance whose window is open now
status.upcomingMaintenance; // scheduled maintenance, soonest first
status.resolvedIncidents; // closed in the last 90 days, newest first, at most 50

const incident = await kookee.status.getIncident(status.activeIncidents[0].id);
incident.updates; // the whole timeline, newest first: [{ id, status, body, bodyHtml, createdAt }]
```

A component's `status` is `operational`, `degraded_performance`, `partial_outage`,
`major_outage`, or `under_maintenance` while a maintenance on it is in progress. `uptime` is the
share of the last 90 days not in major outage, from 0 to 1, and `null` when the component hides
it or is too new; `days` lists only the days that were not operational all day. An update's
`body` is its Markdown and `bodyHtml` the same rendered, which `styles/content.css` styles
inside an element with the `kookee-entry-content` class. Drafts are never returned:
`getIncident` answers an unknown or unpublished incident with `INCIDENT_NOT_FOUND`.

Both reads are not counted against the monthly API quota, have a rate limit of their own, and
are cacheable for 30 seconds.

`@kookee/react/status` renders both as the hosted page does (`StatusHeadline`,
`StatusOverview`, `StatusIncidentArticle`, `StatusBadge`); see the `@kookee/react` README.

## Widget

What the chat widget of `@kookee/react` draws its panel from: the project's stored widget
settings, and the content of its Home and Help tabs. You only need it to build a widget of
your own.

```typescript
const { project, brand, locale, config, content, status, surveys } = await kookee.widget.get({ locale: 'fr-CA' });

locale; // 'fr': the project language the content is in, or the default when it has no match
config?.tabs; // ['home', 'ask', 'help', 'feedback'] in order, any of them; null when the project has not set the widget up
config?.links; // [{ label, url }], the project's own links for Home
config?.homeImageUrl; // an uploaded image for the top of Home, in place of the accent color
config?.statusBanner; // false when the project turned off Home's incident banner
project.logoUrl; // the project's logo, set in its settings
brand?.primary; // the project's main colour, '#rrggbb'; brand is null when the project set none
brand?.poster; // { color, text, matrix } for Kookee's drawings, null with the pictures off
content?.announcement; // the newest announcement
content?.news; // changelog entries, announcements and blog posts, newest first
content?.articles; // public help articles, most viewed first
status?.incidents; // active incidents and maintenance in progress, for Home's banner
surveys; // the active surveys, with their texts in the requested language
```

Each of `status.incidents` has its `id`, `title`, `kind`, `impact`, `status` and `url`, its page
on the hosted status page (`null` while that page is not public). The whole page is in
[Status](#status).

`brand.poster` prints Kookee's drawings in the project's colours: `matrix` holds the 20 values of
an SVG `feColorMatrix` in sRGB, and `color` and `text` are the flat ground of a header and the text
on it.

The stored texts (`title`, `greeting`, `placeholder`, `suggestions`, `links`) are in one
language; a multi-language site sets them per page in code. `content` comes only when the
stored tabs include Home or Help. Pass `content: true` to get it
regardless, for a widget whose tabs are set in code. The request is not counted against the
monthly API quota, has its own rate limit, and is cacheable for a minute.

The widget's Feedback tab sends the team a message:

```typescript
await kookee.widget.sendFeedback({
  category: 'bug', // 'feature' | 'improvement' | 'bug' | 'other'
  message: 'The export button does nothing',
  email: 'visitor@example.com', // optional, for a follow-up; never verified
  pageUrl: 'https://example.com/billing', // optional
});
```

It waits for review on the dashboard's Feedback page and is public only once a team member adds
it to the board. Sending is limited per address and per project: `RATE_LIMIT_EXCEEDED` and
`WIDGET_FEEDBACK_LIMIT_REACHED` say so.

Each of `surveys` is a question the team asks visitors: `id`, `type` (`scale`, `emoji` or
`choice`), `question`, `followUp` (the question that asks for a comment, or `null`), `scale`
(`{ min, max, minLabel, maxLabel }`: the range of a scale survey from 0 or 1 to at most 10 with its
end labels, and 1 to the emoji count for an emoji survey; `null` for a choice survey), `emojis`
(the 2 to 5 emoji of an emoji survey, from the worst to the best: a pick sends its place, from 1),
`choices` (`{ id, label }` for a choice survey), `maxChoices` (how many of them a visitor may pick,
1 to 6) and `targeting`: `trigger` (`auto` on matching pages, `manual` when the site's code asks),
`include` and `exclude` (path patterns, `*` for any run of characters), `audience` (`everyone` or
`identified`) and `repeatAfterDays` (`null` asks once).
The widget of `@kookee/react` applies these rules in the browser. The list is empty once the
owner's plan has used its monthly responses.

A visitor's answer:

```typescript
await kookee.widget.respondToSurvey(survey.id, {
  score: 9, // a number within survey.scale, or choiceIds: ['a1b2c3d4e5'] for a choice survey
  comment: 'Setup took two minutes', // optional, up to 2,000 characters
  visitorId: 'v_123', // required: one response per visitor counts within the repeat window
  locale: 'en',
  pageUrl: 'https://example.com/settings', // optional
});
```

A repeat from the same visitor within the repeat window is accepted and stores nothing, so a
retry is safe. `SURVEY_NOT_FOUND` means the survey is no longer active, `SURVEY_RESPONSE_INVALID`
a score or a choice the survey does not have, or more choices than `maxChoices`, and
`SURVEY_RESPONSE_LIMIT_REACHED` the plan's monthly responses or the project's hourly limit.
`RATE_LIMIT_EXCEEDED` limits each address.

## Forms

A form the team builds in Kookee: fields, sections whose rows a visitor can repeat, and fields
that show only when a condition holds. `@kookee/react/forms` renders one (`KookeeForm`, and
`EntryForms` for the forms inside a post), and `https://kookee.dev/forms/latest.js` renders the
forms of any page. The methods below are for a form UI of your own.

```typescript
import { evaluateForm, isFormSupported } from '@kookee/sdk';

const form = await kookee.forms.get('0b8f7a52-3c1e-4d7a-9f2b-6a1d2c3e4f50', { locale: 'de' });

form.status; // 'open' | 'closed': a closed form has its texts and no items
form.locale; // the project language the texts are in, or the default one
form.items; // fields and sections, in order
isFormSupported(form); // false when the form uses something this SDK version does not know

const { values, hidden, errors } = evaluateForm(form, answers);
// values: the answered, valid values of the shown fields, trimmed
// hidden: the ids of the items whose condition fails
// errors: [{ path, code }], the same checks the API runs

const result = await kookee.forms.submit(form.id, {
  values: answers,
  locale: form.locale,
  pageUrl: location.href, // optional: http(s), up to 2,048 characters
  elapsedMs: Date.now() - shownAt, // the time since the form showed
});
if (!result.ok) result.errors; // [{ path, code }]: nothing was stored
```

`answers` is an object keyed by field id:

- short text, long text, email, phone, URL and date (`YYYY-MM-DD`): a string
- number: a number, or a string that holds one
- single choice: an option id
- multiple choice: a list of option ids
- checkbox: a boolean
- a repeating section: a list of rows under the section id, each row an object keyed by field id

A field whose condition fails is dropped, and so is an empty row. An error's `path` is a field
id, `<sectionId>.<row>.<fieldId>` for a field in a row (`row` is the row's index in `answers`),
a section id for too few or too many rows, or `form` when all the text answers together pass
50,000 characters. Its `code` is one of `FORM_ERROR_CODES`: `required`, `tooShort`, `tooLong`,
`tooSmall`, `tooLarge`, `email`, `url`, `phone`, `date`, `number`, `option`, `tooFew`,
`tooMany` and `invalid`. `hidden` holds `<sectionId>.<row>.<fieldId>` for a field hidden in one
row.

The API marks a submission as possible spam when it comes sooner than 2 seconds after the form
showed, or has a value in `kookee_hp`, the honeypot: give it the value of an input that people never
see. Your team sees it in the dashboard, but it sends no notification or webhook. Both answer
`{ ok: true }`, so a bot learns nothing.

A browser keeps a form for 60 seconds. `get(id, { fresh: true })` skips that copy, for a reload
after an answer named a field the form you have lacks. Refused requests reject with a
`KookeeApiError`:

- `FORM_NOT_FOUND` (404): no such form, or a draft
- `FORM_CLOSED` (409): the form takes no answers
- `FORM_SUBMISSION_LIMIT_REACHED`: the owner's plan used its monthly submissions (403), or the
  project took too many in the last hour (429)
- `RATE_LIMIT_EXCEEDED` (429): too many submissions from one address
- `VALIDATION_ERROR` (400): a body that is not a submission

## Polls

A poll the team builds in Kookee: one to five questions that a reader answers one after another,
inside a post or anywhere else. `@kookee/react/forms` renders one (`KookeePoll`, and `EntryForms`
for the polls inside a post), and `https://kookee.dev/forms/latest.js` renders the polls of any
page. The methods below are for a poll UI of your own.

```typescript
const poll = await kookee.polls.get('4c1d0b8e-2f6c-4e8a-9f3b-2a6d5c7e9f10', { locale: 'de' });

poll.status; // 'open' | 'closed' | 'full': a full poll takes no new voters until next month
poll.closesAt; // when it closes, or null
poll.resultsVisibility; // 'afterVote' | 'afterClose' | 'team'
poll.locale; // the project language all the texts are in
poll.questions; // in order; each has the fields of a survey, without targeting, and its results

const { answer, results } = await kookee.polls.vote(poll.id, {
  questionId: poll.questions[0].id,
  choiceIds: ['a1b2c3d4e5'], // up to maxChoices ids, or score: 4 for a scale or an emoji question
  comment: 'We need it for the sales team', // optional, up to 2,000 characters
  visitorId: 'v_123', // required: one answer per visitor to each question
  locale: poll.locale,
  pageUrl: location.href, // optional
});

answer; // the stored answer: the first one when this visitor had already answered
results; // { votes, mean, options: [{ key, votes }] }, or null while readers may not see them
```

`votes` counts the people who answered, so with several answers per person the votes of the
options add up to more. An option's `key` is the id of a choice, or the place of an emoji from
`'1'`. A scale question has no options and a `mean`.

**Show the `results` of a question only after the reader answered it, or once the poll closed.**
With `resultsVisibility: 'afterVote'` the API sends them with the poll to every reader, and a
number a reader sees before the vote pulls votes to the leader. While a poll is open, a question
has no results until 10 people answered it.

Kookee stores the answers and holds each visitor to one, but it does not tell you what this
visitor answered before. Keep the answers in the browser to skip the questions a returning reader
has answered. A repeat stores nothing, so a retry is safe. Neither call counts against the monthly
API quota. Refused requests reject with a `KookeeApiError`:

- `POLL_NOT_FOUND` (404): no such poll
- `POLL_CLOSED` (409): the poll takes no votes
- `SURVEY_RESPONSE_INVALID` (400): a question the poll does not have, or an answer that does not
  fit it. The team may have changed the question: load the poll again
- `SURVEY_RESPONSE_LIMIT_REACHED` (403): the owner's plan used its monthly responses
- `RATE_LIMIT_EXCEEDED` (429): too many votes from one address or on one project

## Cookie Consent

The consent widget ships on its own subpath, so it is only bundled if you use it. Categories,
services, texts, appearance and Google Consent Mode are configured per project in Kookee; the
widget loads that configuration with your API key.

```typescript
import { initKookeeConsent } from '@kookee/sdk/consent';

const consent = initKookeeConsent({ apiKey: 'your-api-key' });

// Runs once the visitor has consented and the scripts gated on that category have loaded
consent.on('analytics', () => {
  // load gtag / analytics here
});

consent.onChange((choices) => console.log(choices)); // { analytics: true, marketing: false }
consent.isGranted('marketing');
consent.show(); // reopen the preferences dialog, e.g. from a "Cookie settings" link
await consent.ready; // config loaded, and any stored consent applied with its scripts loaded
```

For a plain HTML page use the `<script>` build instead. It auto-initializes from the tag's
`data-api-key` attribute and exposes the API as the `KookeeConsent` global. Tracker scripts
tagged with `type="text/plain"` and `data-kookee-consent="<category>"` are activated only
after consent:

```html
<script async src="https://kookee.dev/consent/latest.js" data-api-key="your-api-key"></script>
<script
  type="text/plain"
  data-kookee-consent="analytics"
  src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXX"
></script>
```

Gated tags run in document order. After a blocking external script (`src` without `async`),
the next tag waits for it to load, for at most 10 seconds, so an inline snippet can call the
library above it. The tags keep their CSP `nonce`.

`initKookeeConsent` returns the page's one instance on every call, and the options of later
calls are ignored. React StrictMode, a remount or the script included twice never show a
second banner or record the decision twice.

The complete embed snippet (Consent Mode defaults plus a stub that queues API calls made
before the script loads) is in your project's consent settings in Kookee.

TypeScript projects that call the `KookeeConsent` global from code declare it once, taking the
type from this package:

```typescript
import type { KookeeConsentApi } from '@kookee/sdk/consent';
declare global {
  var KookeeConsent: KookeeConsentApi;
}
```

Without the package installed, download `https://kookee.dev/consent/latest.d.ts` into your
types folder instead — it declares the same global with no imports. That copy is a snapshot: it
does not update when the script does, so prefer the package wherever you already have npm.

## Health Check

```typescript
const health = await kookee.health();
// { status: 'ok', projectId: '...', timestamp: '...' }
```

## Reactions

Blog posts, help articles, and changelog entries support reactions:

```typescript
// Available reaction types: 'fire' | 'heart' | 'rocket' | 'eyes' | 'mindblown'
await kookee.blog.react('post-id', { reactionType: 'heart', action: 'add' });

// Remove a reaction
await kookee.blog.react('post-id', { reactionType: 'heart', action: 'remove' });
```

## Localization

Most endpoints support locale options:

```typescript
// Specify locale
const posts = await kookee.blog.list({ locale: 'de' });

// With fallback to default locale if translation doesn't exist
const post = await kookee.blog.getBySlug('hello-world', { locale: 'de', fallback: true });

// A regional tag gets the project's language: 'pt-BR' reads your 'pt' content
const help = await kookee.help.list({ locale: 'pt-BR' });
```

Translation endpoints return a narrow `EntryTranslationsMap` keyed by locale code. Each value is a lightweight summary (`id`, `slug`, `locale`, `title`, and the translation's own `category` as `{ slug }` or `null`) — **not** a full entry. To load the full body of a translation, fetch it with `getBySlug` / `getById` using the target locale. `blog`, `help`, `changelog` and `pages` look the slug up among their own type's entries:

```typescript
const translations = await kookee.blog.getTranslationsBySlug('hello-world');
// {
//   en: { id, slug, locale: 'en', title, category },
//   de: { id, slug, locale: 'de', title, category },
//   ...
// }

// To load the full German version:
const germanPost = await kookee.blog.getBySlug('hello-world', { locale: 'de' });
```

Categories are per locale too. `help.categories()`, `blog.categories()` and `entries.getCategories()` return the categories of the requested locale, falling back to the default locale per category, and of the default locale when you pass no `locale`. Each `EntryCategory` carries its `locale` and the `translationGroupId` it shares with its translations, so you can map a category across locales. Its `icon` is an emoji or `null`, and a help category also has `illustration`, the name of the drawing Kookee shows for it (`null` when it has none).

## Paginated Response

All list endpoints return a paginated response:

```typescript
interface PaginatedResponse<T> {
  data: T[];
  total: number;
  limit: number;
  page: number;
  totalPages: number;
}
```

## Comments

Comments are **read-only** through the SDK — the public REST API exposes `GET /entries/:id/comments` only. Posting, editing, and deleting comments happens inside the Kookee dashboard / portal UI by authenticated project members; there is no public write endpoint.

`getComments()` is available across modules and returns the same shape:

```typescript
const comments = await kookee.blog.getComments('post-id', { page: 1, limit: 20 });
// or: kookee.changelog.getComments(...), kookee.help.getComments(...),
//     kookee.announcements.getComments(...), kookee.pages.getComments(...),
//     kookee.entries.getComments(...)
```

Each comment carries rich content as a Tiptap JSON document, a pre-rendered `contentHtml` string for direct injection into the DOM, optional file attachments, and an `isOfficial` flag set when the author is a project owner / admin. Comments are flat — there are no nested replies.

```typescript
interface EntryComment {
  id: string;
  content: JSONContent; // Tiptap JSON document — use this when you need to re-render
  contentHtml: string; // pre-rendered HTML — fastest path for display
  isOfficial: boolean; // true when author is a project owner/admin
  attachments: EntryCommentAttachment[];
  createdAt: string;
  updatedAt: string;
  author: EntryAuthor;
}

interface EntryCommentAttachment {
  id: string;
  fileId: string;
  file: EntryCommentAttachmentFile;
  createdAt: string;
}

interface EntryCommentAttachmentFile {
  id: string;
  path: string;
  originalName: string;
  mimeType: string;
  size: number;
  public: boolean;
}
```

The simplest render path is `contentHtml`:

```tsx
return comments.data.map((comment) => (
  <div key={comment.id} className="kookee-entry-content" dangerouslySetInnerHTML={{ __html: comment.contentHtml }} />
));
```

Use `content` (Tiptap JSON) when you want to render with your own Tiptap pipeline, transform the document, or feed it back into an editor.

> **Per-project enable**: comments are only returned when the project owner has enabled commenting for the entry's module in their portal settings. Until then, `getComments()` returns an empty list.

## List vs. Detail Responses

Entry endpoints come in two flavours with **different shapes**:

- **List responses** (`blog.list()`, `entries.list()`, …) return `*ListItem` types — these do **not** include `contentHtml`. Use `excerptHtml` instead for previews. The exception is `faq.list()`: a FAQ shows every answer, so its `FaqItem`s carry `contentHtml` and `contentText`.
- **Search responses** (`help.search()`) return `HelpSearchResult` which extends the list item with `matchedChunk: string | null` — a plain-text snippet from the best matching section of the article — and `score: number | null`, that match's similarity. Both are `null` when the server fell back to text search.
- **Detail responses** (`blog.getBySlug()`, `help.getById()`, …) return `*Detail` types — these include `contentHtml` for full content rendering, and `contentMarkdown` when the request passed `markdown: true`.

```typescript
// List: no contentHtml, only excerptHtml
const posts = await kookee.blog.list({ limit: 10 });
for (const post of posts.data) {
  renderPreview(post.excerptHtml); // ✅ available on list
  // renderFull(post.contentHtml);  // ❌ type error — not on list
}

// Detail: contentHtml is available
const post = await kookee.blog.getBySlug('hello-world');
renderFull(post.contentHtml); // ✅ available on detail
```

Both carry `links` (`EntryLinks`): the targets of the entry links in their bodies, keyed by
entry id, each with the `type`, `id`, `slug`, `locale` and `category` a `getPath` reads, and a
`fallback` (the default-locale version) when the target is in another locale. An id the API
could not resolve to a published entry is left out. Export rows carry it too. A client created
with [`getPath`](#entry-links) has already applied it.

Bodies are HTML from the Kookee editor. Besides the usual elements, they hold three of its own:

- `<a data-entry-id="…">` — a link to another entry. It has no `href` until resolved, and keeps
  `data-entry-id` after.
- `<a data-button="primary" href="…">` — a link shown as a button, a call to action. One to an
  entry has `data-entry-id` in place of the `href` until resolved.
- `<aside data-callout="note">` — a callout around one or more blocks; the variants are `note`,
  `tip`, `important`, `warning` and `caution`. In markdown it is a GitHub alert (`> [!TIP]`).

`@kookee/react`'s `content.css` styles callouts and buttons; with a stylesheet of your own,
target these selectors.

## Categories on entries

Every entry response (list _and_ detail) includes both `categoryId: string | null` **and** a resolved `category: EntryCategoryRef | null`. No client-side join required:

```typescript
const results = await kookee.help.search({ query: 'how to reset password' });
for (const result of results) {
  // result.category is already populated by the server
  console.log(result.title, '→', result.category?.name);
}

type EntryCategoryRef = {
  id: string;
  slug: string;
  name: string;
  icon: string | null;
  description: string | null;
};
```

When an entry has no category assigned, `category` is `null` and `categoryId` is `null` — guard accordingly.

## Fields on entries

Every entry response (list _and_ detail) carries a `fields` array holding both the built-in fields for that entry type (a changelog's type and version, say) and any custom fields configured for the project. Three helpers read it:

```typescript
import { fieldOptionKey, fieldStringValue, findField } from '@kookee/sdk';

const entry = await kookee.changelog.getBySlug('v1-0-0');

// Select fields: the stable option key, e.g. 'feature' | 'fix' | 'improvement'
fieldOptionKey(entry.fields, 'changelogType');

// Text fields: the string value, or undefined when unset
fieldStringValue(entry.fields, 'version');

// The whole row, when you also need displayValue or color
const type = findField(entry.fields, 'changelogType');
type?.displayValue; // 'New Feature' — localized, safe to render
type?.color; // '#22c55e' | null
```

Prefer `optionKeys` over `displayValue` whenever behavior depends on the choice. Keys are stable identifiers, while display values are translated per locale and change whenever someone edits a label:

```typescript
// Good — stable across renames and locales
if (fieldOptionKey(entry.fields, 'changelogType') === 'feature') {
  /* ... */
}

// Fragile — breaks under translation or a label edit
if (findField(entry.fields, 'changelogType')?.displayValue === 'New Feature') {
  /* ... */
}
```

Every helper returns `undefined` for a missing or unset field, so an entry type that has no such field needs no special-casing at the call site.

Filter a list by a field using the same slug and option key:

```typescript
const features = await kookee.changelog.list({ filter: { changelogType: 'feature' } });
```

## Cancelling Requests

Every read method takes an optional `AbortSignal` as its **last** argument, forwarded
straight to `fetch`:

```typescript
const controller = new AbortController();

const posts = kookee.blog.list({ limit: 10 }, controller.signal);

// Abandon the request — e.g. the user navigated away or typed a new search term
controller.abort();
```

The signal always comes after the method's own arguments, so its position varies:

```typescript
kookee.blog.list({ limit: 10 }, signal);
kookee.blog.getBySlug('my-post', { locale: 'en' }, signal);
kookee.blog.getTags(signal);
kookee.feedback.getById('post-uuid', signal);
kookee.help.chat({ messages }, signal);
kookee.help.chatStream({ messages }, signal);
```

Aborting `chatStream` is how you stop an answer: the request is dropped, the server stops
generating, and the turn is billed only for what it had already spent.

An aborted request rejects with an `AbortError`, which is not a `KookeeApiError` — check
for it before treating a rejection as a real failure:

```typescript
try {
  await kookee.blog.list({ limit: 10 }, controller.signal);
} catch (error) {
  if (error instanceof DOMException && error.name === 'AbortError') return; // expected
  throw error;
}
```

Pass the signal as a **parameter**, never as a field on the params object — params are
serialised into the query string.

With `timeoutMs` configured, a request given its own signal stops at whichever comes first:
your abort rejects with an `AbortError`, the deadline with a `TimeoutError`. `help.chat` and
`help.chatStream` are never timed out.

## Error Handling

```typescript
import { Kookee, KookeeApiError } from '@kookee/sdk';

try {
  const post = await kookee.blog.getBySlug('non-existent');
} catch (error) {
  if (error instanceof KookeeApiError) {
    console.error(`Error ${error.code}: ${error.message}`);
    console.error(`Status: ${error.status}`);
  }
}
```

A typed `getById` (`blog`, `changelog`, `announcements`, `help`, `pages`) rejects with
`ENTRY_NOT_FOUND` and status 404 when the id belongs to an entry of another type, the same
error as for an id that does not exist.

## Styling Entry Content

Render an entry's `contentHtml` inside an element with the class `kookee-entry-content` —
that class is the styling contract, and it works in any framework:

```html
<!-- Vanilla / Angular / Vue — add the class yourself -->
<div class="kookee-entry-content" [innerHTML]="post.contentHtml"></div>
```

```tsx
// React — <EntryContent> from @kookee/react adds the class for you
<EntryContent entry={post} />
```

The SDK ships two optional stylesheets. Every rule in both is scoped under
`.kookee-entry-content`, so importing them can never restyle anything else on your page:

- **`styles/content.css`** — content widget styling: syntax-highlighted code blocks
  (VS Code Dark+ theme), the copy button and language label, inline code, file
  attachment chips, and @mentions. Everyone should import this.
- **`styles/typography.css`** — baseline text styling (headings, lists, tables, images,
  blockquotes, task lists). Import it if your app has no typography system of its own; it
  inherits your page's font and colors and only adds rhythm and hierarchy. **Tailwind
  apps should skip it** and keep using their `prose` classes.

```typescript
import '@kookee/sdk/styles/content.css';
import '@kookee/sdk/styles/typography.css'; // only without your own typography system
```

Or via CDN:

```html
<link rel="stylesheet" href="https://unpkg.com/@kookee/sdk/styles/content.css" />
<link rel="stylesheet" href="https://unpkg.com/@kookee/sdk/styles/typography.css" />
<!-- also served next to the script build: -->
<link rel="stylesheet" href="https://kookee.dev/sdk/content.css" />
```

**Tailwind v4 apps**: import content.css into a cascade layer so your `prose-code:`
utilities keep winning over the defaults:

```css
@import '@kookee/sdk/styles/content.css' layer(components);
```

The flip side of the layered import: `prose`'s own `pre` styles and `prose-code:`
utilities also reach elements _inside_ code blocks, and the layered stylesheet can't
defend against them. If you render entry content inside `prose` containers, add this
unlayered guard once:

```css
.kookee-entry-content .kookee-code-block pre {
  margin: 0;
  border-radius: 0;
}

.kookee-entry-content .kookee-code-block pre code {
  background: none;
  padding: 0;
  border: none;
  border-radius: 0;
  font-size: 0.875rem;
}
```

### Theming

content.css reads every color from a custom property with a light-theme fallback, so you
can restyle it from `:root` without touching the stylesheet:

- `--kookee-code-*` — code styling: font, block and header backgrounds, inline-code
  colors.
- `--kookee-file-chip-bg`, `--kookee-file-chip-border`, `--kookee-file-chip-fg`,
  `--kookee-file-chip-hover-bg`, `--kookee-file-chip-muted` — file attachment chip
  background, border, text color (defaults to `inherit`), hover fill, and the muted
  color used for the icon and size label.
- `--kookee-mention-bg`, `--kookee-mention-fg` — @mention pill background (defaults to a
  tint of the text color) and text color (defaults to `inherit`).

Map them to your design system's tokens:

```css
:root {
  --kookee-code-font: var(--font-mono);
  --kookee-code-inline-bg: #eef;
  --kookee-file-chip-bg: var(--muted);
  --kookee-file-chip-border: var(--border);
  --kookee-file-chip-muted: var(--muted-foreground);
}
```

The fallbacks are light-theme values and do not react to your theme. If your app has a
dark mode, map at least `--kookee-file-chip-bg` and `--kookee-file-chip-border` to tokens
that flip with it — otherwise the chip keeps its light background while your text color
goes light, and the file name becomes unreadable.

For changes beyond colors, target the markup directly — the chip is an
`<a class="sb-file-chip">` containing `.sb-file-chip__icon`, `.sb-file-chip__name`
(truncated at 150px), and `.sb-file-chip__size`:

```css
.kookee-entry-content .sb-file-chip__name {
  max-width: 240px;
}
```

## TypeScript

The SDK is written in TypeScript and provides full type definitions:

```typescript
import type {
  // Entry base & shared
  BaseEntry,
  EntryDetailFields,
  EntryType,
  EntryStatus,
  EntryAuthor,
  EntryTag,
  EntryTagWithCount,
  EntryCategory,
  EntryCategoryRef,
  EntryComment,
  EntryCommentAttachment,
  EntryCommentAttachmentFile,
  EntryTranslationSummary,
  EntryTranslationsMap,
  EntryLinks,
  EntryLinkTarget,

  // SEO
  GetPath,
  PathEntry,
  ExportEntry,
  ExportParams,
  EntrySeo,
  EntrySeoOptions,
  EntrySeoAlternate,
  SitemapOptions,
  FeedOptions,
  LlmsOptions,

  // Entry variants — LIST responses (no contentHtml)
  GenericEntryListItem,
  BlogEntryListItem,
  PageEntryListItem,
  HelpArticleListItem,
  ChangelogEntryListItem,
  AnnouncementListItem,
  FaqItem, // with contentHtml and contentText: a FAQ list carries the answers
  TypedEntryListItem,
  AnyEntryListItem,

  // Entry variants — DETAIL responses (with contentHtml)
  GenericEntryDetail,
  BlogEntryDetail,
  PageEntryDetail,
  HelpArticleDetail,
  ChangelogEntryDetail,
  AnnouncementDetail,
  FaqItemDetail,
  TypedEntryDetail,
  AnyEntryDetail,

  // Type-specific metadata
  TypeSpecific,
  BlogTypeSpecific,
  PageTypeSpecific,
  HelpArticleTypeSpecific,
  ChangelogTypeSpecific,
  AnnouncementTypeSpecific,

  // Changelog & Announcement specific
  ChangelogType,
  AnnouncementType,

  // Help Center
  HelpSearchResult,
  HelpArticleVisibility,
  HelpChatMessage,
  HelpChatParams,
  HelpChatResponse,
  HelpChatSource,
  HelpChatSourceCategory,
  HelpChatStreamChunk,

  // Feedback
  FeedbackKanbanColumn,
  FeedbackPost,
  FeedbackPostListItem,
  FeedbackColumnType,
  FeedbackPostCategory,
  FeedbackSortOption,
  FeedbackAuthor,
  FeedbackAssignee,
  FeedbackComment,
  FeedbackCommentAttachment,
  FeedbackTopContributor,
  FeedbackVoteInput,
  FeedbackVoteResult,
  FeedbackVisitorVotes,
  CreateFeedbackPostParams,
  CreateFeedbackCommentParams,
  CreatedFeedbackPost,
  CreatedFeedbackComment,
  ListMyFeedbackPostsParams,
  DeleteFeedbackPostParams,
  DeleteFeedbackPostResponse,
  DeleteFeedbackCommentParams,
  DeleteFeedbackCommentResponse,

  // User & Identity
  KookeeUser,
  ExternalUser,

  // Reactions
  ReactionType,
  ReactParams,
  ReactResponse,

  // Status
  StatusPage,
  StatusIndicator,
  StatusComponent,
  ComponentStatus,
  StatusUptimeDay,
  StatusIncident,
  StatusIncidentDetail,
  IncidentUpdate,
  IncidentKind,
  IncidentStatus,
  IncidentImpact,

  // Forms
  PublicForm,
  PublicFormItem,
  PublicFormField,
  PublicFormSection,
  FormFieldType,
  FormOption,
  FormCondition,
  FormRule,
  FormOperator,
  FormValues,
  FormRowValues,
  FormFieldValue,
  FormError,
  FormErrorCode,
  FormEvaluation,
  FormsGetParams,
  FormSubmitInput,
  FormSubmitResult,

  // Polls
  PublicPoll,
  PublicPollQuestion,
  PollResults,
  PollResultsVisibility,
  PollAnswer,
  PollsGetParams,
  PollVoteInput,
  PollVoteResult,

  // Common
  ApiError,
  PublicConfig,
  PublicProject,
  PaginatedResponse,
  PaginationParams,
  LocaleOptions,
  OrderDirection,
  KookeeConfig,
  HealthCheckResponse,

  // Rich content (Tiptap JSON)
  JSONContent,
  JSONContentNode,
  JSONContentMark,

  // Module request parameter shapes
  EntriesListParams,
  EntriesGetByIdParams,
  EntriesGetBySlugParams,
  EntriesGetCommentsParams,
  EntriesGetCategoriesParams,
  EntriesGetTranslationsBySlugParams,
  BlogCategoriesParams,
  BlogListParams,
  BlogGetBySlugParams,
  BlogGetByIdParams,
  BlogGetCommentsParams,
  HelpCategoriesParams,
  HelpListParams,
  HelpSearchParams,
  HelpGetBySlugParams,
  HelpGetByIdParams,
  HelpGetCommentsParams,
  ChangelogListParams,
  ChangelogGetBySlugParams,
  ChangelogGetByIdParams,
  ChangelogGetCommentsParams,
  PagesListParams,
  PagesGetBySlugParams,
  PagesGetByIdParams,
  PagesGetCommentsParams,
  AnnouncementListParams,
  AnnouncementGetByIdParams,
  AnnouncementGetCommentsParams,
  FaqListParams,
  FaqGetByIdParams,
  FaqCategoriesParams,
  ConfigListParams,
  FeedbackListParams,
  FeedbackTopContributorsParams,
  FeedbackGetCommentsParams,
} from '@kookee/sdk';
```

## License

MIT
