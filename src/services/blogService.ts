import { getStoreDomain, isShopifyEnabled, storefront } from '../lib/shopify';
import { DEMO_POSTS } from '../data/blogDemoPosts';

/**
 * Blog content — written and published in Shopify admin → Content → Blog posts.
 *
 *  - every visible post of every blog in the store is listed, newest first (scheduled posts appear on their date)
 *  - tags          → the topic filter on /blog
 *  - tag `featured` → the post is pinned as the lead story
 *  - excerpt       → the summary on the cards (empty = start of the post)
 *  - blog's "Search engine listing" title / description → heading and intro of /blog
 *  - metafield `custom.related_products` (Product, list) → "Shop this guide" under the post
 *
 * Needs the `unauthenticated_read_content` Storefront API permission. Without Shopify, demo posts are used.
 */
export interface BlogPostSummary {
  id: string;
  handle: string;
  title: string;
  excerpt: string;
  tags: string[];
  featured: boolean;
  author: string;
  publishedAt: string;
  image: { url: string; alt: string } | null;
}

export interface BlogPost extends BlogPostSummary {
  contentHtml: string;
  authorBio: string;
  seoTitle: string;
  seoDescription: string;
  /** Shopify product handles picked for this post. */
  relatedProducts: string[];
}

export interface BlogIndex {
  heading: string;
  intro: string;
  posts: BlogPostSummary[];
}

const DEFAULT_HEADING = 'Know what you wear and worship';
const DEFAULT_INTRO =
  'Plain-spoken guides to Rudraksha, gemstones, yantras and puja, so you can choose with understanding.';

const FEATURED_TAG = /^featured$/i;
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

interface RawArticle {
  id: string;
  handle: string;
  title: string;
  excerpt: string | null;
  content: string;
  tags: string[];
  publishedAt: string;
  authorV2: { name: string; bio?: string | null } | null;
  image: { url: string; altText: string | null } | null;
}

interface RawFullArticle extends RawArticle {
  contentHtml: string;
  seo: { title: string | null; description: string | null } | null;
  relatedProducts: { references: { nodes: { handle?: string }[] } | null } | null;
}

const SUMMARY_FIELDS = `
  id
  handle
  title
  excerpt
  content(truncateAt: 180)
  tags
  publishedAt
  authorV2 { name bio }
  image { url(transform: { maxWidth: 1400 }) altText }
`;

const toSummary = (a: RawArticle): BlogPostSummary => ({
  id: a.id,
  handle: a.handle,
  title: a.title,
  excerpt: a.excerpt?.trim() || a.content.trim(),
  tags: a.tags.filter((t) => !FEATURED_TAG.test(t)),
  featured: a.tags.some((t) => FEATURED_TAG.test(t)),
  author: a.authorV2?.name?.trim() ?? '',
  publishedAt: a.publishedAt,
  image: a.image ? { url: a.image.url, alt: a.image.altText || '' } : null,
});

let pendingIndex: Promise<BlogIndex> | null = null;

/** Everything /blog needs. Rejects when Shopify can't be read; the page then offers a retry. */
export function getBlogIndex(): Promise<BlogIndex> {
  if (!isShopifyEnabled()) {
    return Promise.resolve({ heading: DEFAULT_HEADING, intro: DEFAULT_INTRO, posts: DEMO_POSTS });
  }
  if (!pendingIndex) {
    pendingIndex = loadIndex();
    pendingIndex.catch((err) => {
      console.warn('[blog] Could not read blog posts from Shopify. Is `unauthenticated_read_content` enabled?', err);
      pendingIndex = null;
    });
  }
  return pendingIndex;
}

interface IndexResponse {
  blogs: { nodes: { seo: { title: string | null; description: string | null } | null }[] };
  articles: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: RawArticle[] };
}

async function loadIndex(): Promise<BlogIndex> {
  const posts: BlogPostSummary[] = [];
  let heading = '';
  let intro = '';
  let after: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    const data: IndexResponse = await storefront<IndexResponse>(
      `query BlogIndex($first: Int!, $after: String) {
         blogs(first: 10) { nodes { seo { title description } } }
         articles(first: $first, after: $after, sortKey: PUBLISHED_AT, reverse: true) {
           pageInfo { hasNextPage endCursor }
           nodes { ${SUMMARY_FIELDS} }
         }
       }`,
      { first: PAGE_SIZE, after }
    );
    if (page === 0) {
      heading = data.blogs.nodes.map((b) => b.seo?.title?.trim()).find(Boolean) ?? '';
      intro = data.blogs.nodes.map((b) => b.seo?.description?.trim()).find(Boolean) ?? '';
    }
    posts.push(...data.articles.nodes.map(toSummary));
    if (!data.articles.pageInfo.hasNextPage) break;
    after = data.articles.pageInfo.endCursor;
  }
  return { heading: heading || DEFAULT_HEADING, intro: intro || DEFAULT_INTRO, posts };
}

const postCache = new Map<string, Promise<BlogPost | null>>();

/** One full post by its handle, or null when it doesn't exist / isn't published. */
export function getBlogPost(handle: string): Promise<BlogPost | null> {
  if (!isShopifyEnabled()) return Promise.resolve(DEMO_POSTS.find((p) => p.handle === handle) ?? null);
  let pending = postCache.get(handle);
  if (!pending) {
    pending = storefront<{ blogs: { nodes: { articleByHandle: RawFullArticle | null }[] } }>(
      `query BlogPost($handle: String!) {
         blogs(first: 10) {
           nodes {
             articleByHandle(handle: $handle) {
               ${SUMMARY_FIELDS}
               contentHtml
               seo { title description }
               relatedProducts: metafield(namespace: "custom", key: "related_products") {
                 references(first: 8) { nodes { ... on Product { handle } } }
               }
             }
           }
         }
       }`,
      { handle }
    ).then((data) => {
      const raw = data.blogs.nodes.map((b) => b.articleByHandle).find(Boolean);
      if (!raw) return null;
      const summary = toSummary(raw);
      return {
        ...summary,
        contentHtml: raw.contentHtml,
        authorBio: raw.authorV2?.bio?.trim() ?? '',
        seoTitle: raw.seo?.title?.trim() || raw.title,
        seoDescription: raw.seo?.description?.trim() || summary.excerpt,
        relatedProducts: (raw.relatedProducts?.references?.nodes ?? []).flatMap((n) => (n.handle ? [n.handle] : [])),
      };
    });
    postCache.set(handle, pending);
    pending.catch((err) => {
      console.warn('[blog] Could not read this post from Shopify:', err);
      postCache.delete(handle);
    });
  }
  return pending;
}

/** Topics in use, most used first. Tags differing only in capitals count as one. */
export function getTopics(posts: BlogPostSummary[]): string[] {
  const counts = new Map<string, { label: string; n: number }>();
  posts.forEach((p) =>
    p.tags.forEach((t) => {
      const entry = counts.get(t.toLowerCase());
      if (entry) entry.n += 1;
      else counts.set(t.toLowerCase(), { label: t, n: 1 });
    })
  );
  return [...counts.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).map((e) => e.label);
}

export const hasTopic = (post: BlogPostSummary, topic: string): boolean =>
  post.tags.some((t) => t.toLowerCase() === topic.toLowerCase());

/** Posts sharing the most tags with this one, topped up with the newest. */
export function getRelatedPosts(post: BlogPostSummary, posts: BlogPostSummary[], count = 3): BlogPostSummary[] {
  const shared = (p: BlogPostSummary) => p.tags.filter((t) => hasTopic(post, t)).length;
  return posts
    .filter((p) => p.handle !== post.handle)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, count);
}

export const formatPostDate = (iso: string): string =>
  new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

// ---------------------------------------------------------------------------
// Post body
// ---------------------------------------------------------------------------

export interface PreparedBody {
  html: string;
  headings: { id: string; text: string; level: 2 | 3 }[];
  minutes: number;
}

/** Links typed in Shopify that point at this store become in-app paths; everything else stays as it is. */
export function toAppPath(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href, window.location.origin);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol)) return null;
  const own = [window.location.host, getStoreDomain()].map((h) => h.replace(/^www\./, ''));
  if (!own.includes(url.host.replace(/^www\./, ''))) return null;
  const path = url.pathname.replace(/^\/blogs\/[^/]+\/tagged\/.*$/, '/blog').replace(/^\/blogs\/[^/]+\/?/, '/blog/').replace(/^\/blog\/$/, '/blog');
  return path + url.search + url.hash;
}

/**
 * Makes the HTML from Shopify's editor fit the site: drops scripts and the fonts / colours that come along when text is
 * pasted from Word or Google Docs, gives headings ids for the contents list, and lets wide tables scroll on phones.
 */
export function prepareBody(contentHtml: string): PreparedBody {
  const doc = new DOMParser().parseFromString(contentHtml, 'text/html');
  doc.querySelectorAll('script, style, link, meta, object, embed').forEach((el) => el.remove());

  doc.body.querySelectorAll<HTMLElement>('*').forEach((el) => {
    const align = el.style.textAlign;
    [...el.attributes].forEach((a) => {
      const unsafeUrl = /^(href|src|action|formaction|xlink:href)$/i.test(a.name) && /^\s*(javascript|vbscript):/i.test(a.value);
      if (/^on/i.test(a.name) || /^(style|class|srcdoc)$/i.test(a.name) || unsafeUrl) el.removeAttribute(a.name);
    });
    if (align === 'center' || align === 'right') el.style.textAlign = align;
  });

  // The page already has its h1 (the post title).
  doc.body.querySelectorAll('h1').forEach((h1) => {
    const h2 = doc.createElement('h2');
    h2.innerHTML = h1.innerHTML;
    h1.replaceWith(h2);
  });

  const headings: PreparedBody['headings'] = [];
  doc.body.querySelectorAll('h2, h3').forEach((h, i) => {
    const text = h.textContent?.trim() ?? '';
    if (!text) {
      h.remove();
      return;
    }
    h.id = `section-${i + 1}`;
    headings.push({ id: h.id, text, level: h.tagName === 'H2' ? 2 : 3 });
  });

  const wrap = (el: Element, className: string) => {
    const box = doc.createElement('div');
    box.className = className;
    el.replaceWith(box);
    box.append(el);
  };
  doc.body.querySelectorAll('table').forEach((t) => wrap(t, 'blog-table'));
  doc.body.querySelectorAll('iframe').forEach((f) => {
    f.setAttribute('loading', 'lazy');
    wrap(f, 'blog-video');
  });
  doc.body.querySelectorAll('img').forEach((img) => img.setAttribute('loading', 'lazy'));
  doc.body.querySelectorAll('a[href]').forEach((a) => {
    const href = a.getAttribute('href') as string;
    if (href.startsWith('#')) return;
    const path = toAppPath(href);
    if (path) {
      a.setAttribute('href', path);
      a.removeAttribute('target');
    } else if (/^https?:/i.test(href)) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    }
  });

  const words = (doc.body.textContent ?? '').trim().split(/\s+/).length;
  return { html: doc.body.innerHTML, headings, minutes: Math.max(1, Math.round(words / 200)) };
}