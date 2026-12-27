import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronDown, Link2, MessageCircle } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { ProductCard } from '../components/ProductCard';
import { BlogCard } from '../components/blog/BlogCard';
import { BlogCover } from '../components/blog/BlogCover';
import { BlogMessage, blogButton } from '../components/blog/BlogMessage';
import '../components/blog/blog.css';
import { MOCK_PRODUCTS } from '../data/products';
import { useBlogIndex, useBlogPost, usePageMeta } from '../hooks/useBlog';
import { SALES_WHATSAPP } from '../lib/contact';
import { formatPostDate, getRelatedPosts, prepareBody, type BlogPost, type PreparedBody } from '../services/blogService';

const ShareButtons: React.FC<{ title: string }> = ({ title }) => {
  const [copied, setCopied] = useState(false);
  const url = window.location.origin + window.location.pathname;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link', url);
    }
  };
  const style =
    'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full border border-vedic-gold/60 bg-white text-xs font-bold hover:bg-vedic-card transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep';
  return (
    <div className="flex flex-wrap gap-2">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" className={style}>
        <MessageCircle className="w-4 h-4 text-emerald-600" /> Share on WhatsApp
      </a>
      <button type="button" onClick={copy} className={style}>
        {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Link2 className="w-4 h-4 text-vedic-goldDeep" />}
        <span aria-live="polite">{copied ? 'Link copied' : 'Copy link'}</span>
      </button>
    </div>
  );
};

const Contents: React.FC<{ headings: PreparedBody['headings']; active?: string }> = ({ headings, active }) => (
  <ol className="space-y-0.5 text-sm">
    {headings.map((h) => (
      <li key={h.id}>
        <a
          href={`#${h.id}`}
          aria-current={active === h.id ? 'location' : undefined}
          className={`block py-1.5 leading-snug border-l-2 transition-colors ${h.level === 3 ? 'pl-7' : 'pl-4'} ${
            active === h.id ? 'border-vedic-gold text-vedic-dark font-bold' : 'border-vedic-gold/25 text-vedic-muted hover:text-vedic-dark'
          }`}
        >
          {h.text}
        </a>
      </li>
    ))}
  </ol>
);

/** The section being read: the last heading that has passed under the site header. */
function useActiveHeading(headings: PreparedBody['headings']): string | undefined {
  const [active, setActive] = useState<string>();
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const passed = headings.filter((h) => (document.getElementById(h.id)?.getBoundingClientRect().top ?? Infinity) < 220);
      setActive(passed[passed.length - 1]?.id);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [headings]);
  return active;
}

const Article: React.FC<{ post: BlogPost }> = ({ post }) => {
  const navigate = useNavigate();
  const index = useBlogIndex();
  const body = useMemo(() => prepareBody(post.contentHtml), [post.contentHtml]);
  const active = useActiveHeading(body.headings);
  const hasContents = body.headings.length > 2;

  const products = useMemo(
    () => post.relatedProducts.flatMap((handle) => MOCK_PRODUCTS.find((p) => p.slug === handle) ?? []).slice(0, 4),
    [post.relatedProducts]
  );
  const related = index.status === 'ready' ? getRelatedPosts(post, index.data.posts) : [];

  usePageMeta(`${post.seoTitle} | Veda Store`, post.seoDescription, {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.seoDescription,
    datePublished: post.publishedAt,
    ...(post.image && { image: post.image.url }),
    ...(post.author && { author: { '@type': 'Person', name: post.author } }),
    publisher: { '@type': 'Organization', name: 'Veda Store' },
  });

  // Links inside the post that point at this site open without reloading the page.
  const onBodyClick = (e: React.MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = (e.target as Element).closest('a')?.getAttribute('href');
    if (!href || !href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    navigate(href);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-24 md:pb-20">
      <Breadcrumb items={[{ label: 'Blog', path: '/blog' }, { label: post.title }]} />

      <article>
        <header className="pt-5 sm:pt-8 max-w-4xl">
          <h1 className="font-serif font-bold text-[34px] sm:text-5xl lg:text-[56px] leading-[1.06] tracking-tight">{post.title}</h1>
          {post.excerpt && <p className="mt-4 sm:mt-5 text-base sm:text-lg text-vedic-charcoal leading-relaxed max-w-2xl">{post.excerpt}</p>}
          <p className="mt-5 text-xs sm:text-sm text-vedic-muted">
            {post.author && <>By <strong className="text-vedic-dark">{post.author}</strong>, </>}
            <time dateTime={post.publishedAt}>{formatPostDate(post.publishedAt)}</time>
            {`. ${body.minutes} min read.`}
          </p>
        </header>

        <BlogCover post={post} eager className="mt-7 sm:mt-9 w-full aspect-[8/5] md:aspect-[5/2] rounded-2xl sm:rounded-3xl" />

        <div className="mt-8 sm:mt-12 grid lg:grid-cols-12 gap-x-10">
          {hasContents && (
            <aside className="lg:col-span-4 xl:col-span-3">
              <details className="group lg:hidden mb-8 rounded-2xl bg-white border border-vedic-gold/40">
                <summary className="flex items-center justify-between min-h-[48px] px-4 text-sm font-bold cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  In this guide <ChevronDown className="w-4 h-4 text-vedic-goldDeep transition-transform group-open:rotate-180" />
                </summary>
                <nav aria-label="In this guide" className="px-4 pb-4"><Contents headings={body.headings} /></nav>
              </details>
              <nav aria-label="In this guide" className="hidden lg:block sticky top-48 max-h-[calc(100vh-14rem)] overflow-y-auto">
                <p className="mb-3 text-sm font-bold">In this guide</p>
                <Contents headings={body.headings} active={active} />
              </nav>
            </aside>
          )}

          <div className={hasContents ? 'lg:col-span-8 min-w-0' : 'lg:col-span-8 lg:col-start-3 min-w-0'}>
            <div className="max-w-[42rem]">
              <div className="blog-body" onClick={onBodyClick} dangerouslySetInnerHTML={{ __html: body.html }} />

              <footer className="mt-10 pt-6 border-t border-vedic-gold/40 space-y-6">
                {post.authorBio && (
                  <p className="text-sm text-vedic-muted leading-relaxed"><strong className="text-vedic-dark">{post.author}.</strong> {post.authorBio}</p>
                )}
                <ShareButtons title={post.title} />
                <div className="rounded-2xl bg-vedic-card border border-vedic-gold/40 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                  <p className="text-sm leading-relaxed">
                    <strong className="block font-serif text-xl leading-tight">Still have a question?</strong>
                    Ask our team on WhatsApp before you buy.
                  </p>
                  <a
                    href={`https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(`Namaste, I read "${post.title}" and have a question.`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${blogButton} shrink-0`}
                  >
                    Ask on WhatsApp
                  </a>
                </div>
              </footer>
            </div>
          </div>
        </div>
      </article>

      {products.length > 0 && (
        <section className="mt-14 sm:mt-20">
          <h2 className="font-serif font-bold text-2xl sm:text-3xl mb-6">Shop this guide</h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-14 sm:mt-20 pt-10 border-t border-vedic-gold/40">
          <h2 className="font-serif font-bold text-2xl sm:text-3xl mb-6">Read next</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {related.map((p) => <BlogCard key={p.id} post={p} compact />)}
          </div>
        </section>
      )}
    </div>
  );
};

/** /blog/:handle — one Shopify blog post. */
export const BlogPostPage: React.FC = () => {
  const { handle = '' } = useParams<{ handle: string }>();
  const post = useBlogPost(handle);

  return (
    <div className="bg-vedic-ivory text-vedic-dark">
      {post.status === 'loading' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24 animate-pulse" role="status" aria-label="Loading post">
          <div className="h-12 max-w-2xl rounded-xl bg-vedic-card" />
          <div className="mt-4 h-5 max-w-lg rounded bg-vedic-card" />
          <div className="mt-9 aspect-[8/5] md:aspect-[5/2] rounded-3xl bg-vedic-card" />
        </div>
      )}
      {post.status === 'error' && (
        <BlogMessage title="This post didn't load" text="Check your internet connection, then try again.">
          <button type="button" onClick={post.retry} className={blogButton}>Try again</button>
        </BlogMessage>
      )}
      {post.status === 'ready' && !post.data && (
        <BlogMessage title="Post not found" text="It may have been moved or unpublished.">
          <Link to="/blog" className={blogButton}>See all posts</Link>
        </BlogMessage>
      )}
      {post.status === 'ready' && post.data && <Article key={post.data.id} post={post.data} />}
    </div>
  );
};