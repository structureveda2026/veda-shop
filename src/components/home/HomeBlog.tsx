import React from 'react';
import { HomeSection, SectionHeader } from './HomeSection';
import { HomeCta } from './HomeCta';
import { BlogCard } from '../blog/BlogCard';
import { useBlogIndex } from '../../hooks/useBlog';
import type { SectionContent } from '../../services/homeService';

/** The three newest posts of the Shopify blog. Not shown while there are none. */
export const HomeBlog: React.FC<{ content: SectionContent }> = ({ content }) => {
  const blog = useBlogIndex();
  if (blog.status !== 'ready' || !blog.data.posts.length) return null;
  return (
    <HomeSection id="blog" tone="ivory">
      <SectionHeader title={content.title} eyebrow={content.eyebrow} description={content.description} />
      <div className="grid gap-6 sm:grid-cols-3 md:gap-8">
        {blog.data.posts.slice(0, 3).map((post) => <BlogCard key={post.handle} post={post} />)}
      </div>
      {content.ctaLabel && content.ctaHref && (
        <div className="mt-10 text-center">
          <HomeCta href={content.ctaHref} variant="secondary">{content.ctaLabel}</HomeCta>
        </div>
      )}
    </HomeSection>
  );
};