import React from 'react';
import { Link } from 'react-router-dom';
import { formatPostDate, type BlogPostSummary } from '../../services/blogService';
import { BlogCover } from './BlogCover';

/** A post in a grid: cover, title, summary, date. The whole card is one link. */
export const BlogCard: React.FC<{ post: BlogPostSummary; compact?: boolean }> = ({ post, compact = false }) => (
  <article className="h-full">
    <Link
      to={`/blog/${post.handle}`}
      className="group flex h-full gap-4 sm:flex-col sm:gap-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep focus-visible:ring-offset-4 focus-visible:ring-offset-vedic-ivory"
    >
      <BlogCover post={post} className="w-28 h-28 sm:w-full sm:h-auto sm:aspect-[8/5] shrink-0 rounded-2xl" />
      <div className="min-w-0 sm:pt-4 flex flex-col flex-1">
        <h3 className="font-serif font-bold text-vedic-dark text-lg sm:text-[22px] leading-tight line-clamp-3 decoration-vedic-gold decoration-2 underline-offset-4 group-hover:underline">
          {post.title}
        </h3>
        {!compact && (
          <p className="mt-2 text-sm text-vedic-muted leading-relaxed line-clamp-2 sm:line-clamp-3">{post.excerpt}</p>
        )}
        <p className="mt-auto pt-2 sm:pt-3 text-xs text-vedic-muted">{formatPostDate(post.publishedAt)}</p>
      </div>
    </Link>
  </article>
);