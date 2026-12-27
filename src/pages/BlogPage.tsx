import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { Breadcrumb } from '../components/Breadcrumb';
import { BlogCard } from '../components/blog/BlogCard';
import { BlogCover } from '../components/blog/BlogCover';
import { BlogMessage, blogButton } from '../components/blog/BlogMessage';
import { useBlogIndex, usePageMeta } from '../hooks/useBlog';
import { formatPostDate, getTopics, hasTopic, type BlogPostSummary } from '../services/blogService';

const PAGE_SIZE = 9;

const LeadStory: React.FC<{ post: BlogPostSummary }> = ({ post }) => (
  <article>
    <Link
      to={`/blog/${post.handle}`}
      className="group grid lg:grid-cols-12 bg-white rounded-3xl overflow-hidden border border-vedic-gold/25 shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep"
    >
      <BlogCover post={post} eager className="lg:col-span-7 w-full aspect-[8/5] lg:aspect-auto lg:h-full lg:min-h-[400px]" />
      <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
        <h2 className="font-serif font-bold text-vedic-dark text-[28px] sm:text-4xl leading-[1.12] decoration-vedic-gold decoration-2 underline-offset-[6px] group-hover:underline">
          {post.title}
        </h2>
        <p className="mt-4 text-sm sm:text-base text-vedic-charcoal leading-relaxed line-clamp-4">{post.excerpt}</p>
        <p className="mt-5 text-xs text-vedic-muted">
          {post.author && <>By {post.author}, </>}
          {formatPostDate(post.publishedAt)}
        </p>
        <span className="mt-6 self-start inline-flex items-center min-h-[44px] px-6 rounded-full bg-vedic-gold group-hover:bg-vedic-goldDark text-vedic-dark text-sm font-bold transition-colors">
          Read the guide
        </span>
      </div>
    </Link>
  </article>
);

const Skeleton = () => (
  <div className="animate-pulse" role="status" aria-label="Loading posts">
    <div className="h-[320px] lg:h-[400px] rounded-3xl bg-vedic-card" />
    <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
      {[0, 1, 2].map((i) => (
        <div key={i} className="aspect-[8/5] rounded-2xl bg-vedic-card" />
      ))}
    </div>
  </div>
);

/** /blog — posts, topics and the heading all come from Shopify (see services/blogService.ts). Filters live in the URL. */
export const BlogPage: React.FC = () => {
  const blog = useBlogIndex();
  const [params, setParams] = useSearchParams();
  const topic = params.get('topic') ?? '';
  const query = params.get('q') ?? '';
  const [visible, setVisible] = useState(PAGE_SIZE);

  const data = blog.status === 'ready' ? blog.data : null;
  const posts = useMemo(() => data?.posts ?? [], [data]);
  const topics = useMemo(() => getTopics(posts), [posts]);

  useEffect(() => setVisible(PAGE_SIZE), [topic, query]);
  usePageMeta(data ? `${data.heading} | Veda Store Blog` : '', data?.intro ?? '');

  const setFilter = (key: 'topic' | 'q', value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const isFiltered = Boolean(topic || query.trim());
  const filtered = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return posts.filter((p) => {
      if (topic && !hasTopic(p, topic)) return false;
      const text = [p.title, p.excerpt, p.author, ...p.tags].join(' ').toLowerCase();
      return words.every((w) => text.includes(w));
    });
  }, [posts, topic, query]);

  const lead = isFiltered ? undefined : posts.find((p) => p.featured) ?? posts[0];
  const rest = filtered.filter((p) => p !== lead);

  const tab = (label: string, value: string) => {
    const active = topic.toLowerCase() === value.toLowerCase();
    return (
      <button
        key={label}
        type="button"
        aria-pressed={active}
        onClick={() => setFilter('topic', value)}
        className={`shrink-0 min-h-[44px] px-1 -mb-px border-b-[3px] text-sm whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:bg-vedic-card ${
          active ? 'border-vedic-gold text-vedic-dark font-bold' : 'border-transparent text-vedic-muted font-medium hover:text-vedic-dark'
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <div className="bg-vedic-ivory text-vedic-dark">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-24 md:pb-20">
        <Breadcrumb items={[{ label: 'Blog' }]} />

        <header className="pt-5 pb-7 sm:pt-8 sm:pb-9 grid gap-6 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8 min-h-[104px]">
            {data && (
              <>
                <h1 className="font-serif font-bold text-[34px] sm:text-5xl lg:text-[56px] leading-[1.05] tracking-tight">{data.heading}</h1>
                <p className="mt-4 text-sm sm:text-base text-vedic-charcoal leading-relaxed max-w-xl">{data.intro}</p>
              </>
            )}
          </div>
          {posts.length > 0 && (
            <div className="lg:col-span-4 relative">
              <Search className="w-4 h-4 text-vedic-goldDeep absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setFilter('q', e.target.value)}
                placeholder="Search the blog"
                aria-label="Search the blog"
                className="w-full h-12 pl-11 pr-11 text-base sm:text-sm bg-white rounded-full border border-vedic-gold/50 placeholder:text-vedic-muted focus:outline-none focus:border-vedic-goldDeep focus:ring-2 focus:ring-vedic-gold/40 [&::-webkit-search-cancel-button]:hidden"
              />
              {query && (
                <button type="button" onClick={() => setFilter('q', '')} aria-label="Clear search" className="absolute right-1 top-1 w-10 h-10 flex items-center justify-center text-vedic-muted hover:text-vedic-dark">
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
        </header>

        {blog.status === 'loading' && <Skeleton />}

        {blog.status === 'error' && (
          <BlogMessage title="The blog didn't load" text="Check your internet connection, then try again.">
            <button type="button" onClick={blog.retry} className={blogButton}>Try again</button>
          </BlogMessage>
        )}

        {data && posts.length === 0 && (
          <BlogMessage title="No posts yet" text="New guides will appear here. Until then, our Rudraksha guide is a good place to start.">
            <Link to="/guides/rudraksha" className={blogButton}>Read the Rudraksha guide</Link>
          </BlogMessage>
        )}

        {posts.length > 0 && (
          <>
            {topics.length > 0 && (
              <div className="-mx-4 px-4 sm:mx-0 sm:px-0 mb-8 sm:mb-10">
                <div role="group" aria-label="Filter by topic" className="flex gap-6 overflow-x-auto no-scrollbar border-b border-vedic-gold/40">
                  {tab('All posts', '')}
                  {topics.map((t) => tab(t, t))}
                </div>
              </div>
            )}

            {lead && <LeadStory post={lead} />}

            {isFiltered && (
              <p className="mb-6 text-sm text-vedic-muted" aria-live="polite">
                {filtered.length} {filtered.length === 1 ? 'post' : 'posts'} found
              </p>
            )}

            {rest.length > 0 && (
              <div className={`grid gap-x-8 gap-y-8 sm:gap-y-12 sm:grid-cols-2 lg:grid-cols-3 ${lead ? 'mt-10 sm:mt-14' : ''}`}>
                {rest.slice(0, visible).map((p) => (
                  <BlogCard key={p.id} post={p} />
                ))}
              </div>
            )}

            {rest.length > visible && (
              <div className="mt-12 text-center">
                <button type="button" onClick={() => setVisible((n) => n + PAGE_SIZE)} className={blogButton}>Show more posts</button>
              </div>
            )}

            {isFiltered && filtered.length === 0 && (
              <BlogMessage title="Nothing matches that" text="Try a shorter search or another topic.">
                <button type="button" onClick={() => setParams({}, { replace: true })} className={blogButton}>Show all posts</button>
              </BlogMessage>
            )}
          </>
        )}
      </div>
    </div>
  );
};