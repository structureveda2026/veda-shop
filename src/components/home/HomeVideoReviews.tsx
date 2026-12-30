import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star } from 'lucide-react';
import { HomeSection, SectionHeader } from './HomeSection';
import { HomeCta } from './HomeCta';
import { SlideRow } from './SlideRow';
import { VideoFrame } from './VideoFrame';
import type { SectionContent, VideoReview } from '../../services/homeService';

const Stars: React.FC<{ rating: number }> = ({ rating }) => (
  <div className="flex gap-0.5 text-vedic-goldDark" role="img" aria-label={`${rating} out of 5 stars`}>
    {[1, 2, 3, 4, 5].map((i) => <Star key={i} className={`w-[18px] h-[18px] ${i <= rating ? 'fill-current' : 'text-black/20'}`} />)}
  </div>
);

const Person: React.FC<{ review: VideoReview; large?: boolean }> = ({ review, large }) => (
  <div className="flex items-center gap-3 min-w-0">
    <span className={`shrink-0 rounded-full bg-vedic-gold flex items-center justify-center font-serif font-bold text-vedic-dark ${large ? 'w-14 h-14 text-3xl' : 'w-11 h-11 text-2xl'}`} aria-hidden="true">
      {Array.from(review.name)[0]?.toUpperCase()}
    </span>
    <div className="min-w-0">
      <h3 className={`font-serif font-bold leading-tight text-vedic-dark ${large ? 'text-3xl' : 'text-[22px]'}`}>{review.name}</h3>
      {review.city && <p className="mt-0.5 text-sm text-vedic-muted">{review.city}</p>}
    </div>
  </div>
);

const ProductLink: React.FC<{ review: VideoReview; className?: string }> = ({ review, className = '' }) =>
  review.productHandle ? (
    <Link
      to={`/products/${review.productHandle}`}
      className={`items-center justify-center min-h-[44px] rounded-full bg-vedic-gold hover:bg-vedic-goldDark px-5 py-2 text-sm font-semibold leading-tight text-center text-vedic-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep focus-visible:ring-offset-2 ${className}`}
    >
      <span className="line-clamp-2">{review.productTitle ? `Shop ${review.productTitle}` : 'Shop this product'}</span>
    </Link>
  ) : null;

/**
 * Customer video reviews from Shopify (`home_video_review`). Not shown until the first one is added. A single review with a
 * quote gets a wide layout with the words beside the video; several become a sliding row of cards.
 */
export const HomeVideoReviews: React.FC<{ content: SectionContent; reviews: VideoReview[] }> = ({ content, reviews }) => {
  // One at a time: starting a video stops the one before it.
  const [playing, setPlaying] = useState('');
  if (!reviews.length) return null;

  const video = (r: VideoReview) => (
    <VideoFrame
      id={r.id}
      title={`${r.name}'s review`}
      poster={r.poster}
      sources={r.sources}
      embedUrl={r.embedUrl}
      playing={playing === r.id}
      onPlay={() => setPlaying(r.id)}
      onEnded={() => setPlaying('')}
    />
  );

  const [only] = reviews;
  const wide = reviews.length === 1 && Boolean(only.quote);

  return (
    <HomeSection id="video-reviews" tone="white">
      <SectionHeader title={content.title} eyebrow={content.eyebrow} description={content.description} />

      {wide ? (
        <div className="max-w-4xl mx-auto grid md:grid-cols-[320px_1fr] rounded-[28px] border border-vedic-gold/60 bg-vedic-ivory overflow-hidden">
          <div className="p-3 sm:p-4 w-full max-w-[360px] mx-auto">{video(only)}</div>
          <div className="flex flex-col justify-center px-6 pt-3 pb-8 md:py-10 md:pl-8 md:pr-12">
            {only.rating && <Stars rating={only.rating} />}
            <blockquote className={`font-serif font-semibold text-[28px] md:text-4xl leading-[1.18] text-vedic-dark [text-wrap:balance] ${only.rating ? 'mt-4' : ''}`}>“{only.quote}”</blockquote>
            <div className="mt-7 pt-6 border-t border-vedic-gold/50"><Person review={only} large /></div>
            <ProductLink review={only} className="mt-6 flex md:inline-flex md:self-start md:px-7" />
          </div>
        </div>
      ) : (
        <SlideRow label="Customer video reviews">
          {reviews.map((r) => (
            <li key={r.id} className="snap-start shrink-0 w-[78%] max-w-[320px] sm:w-[300px] lg:w-[calc(25%-15px)] flex flex-col rounded-[28px] border border-vedic-gold/60 bg-vedic-ivory p-3">
              {video(r)}
              <div className="flex flex-col flex-1 px-2 pt-4 pb-2">
                <Person review={r} />
                {r.rating && <div className="mt-3"><Stars rating={r.rating} /></div>}
                {r.quote && <p className="mt-3 text-[15px] leading-relaxed text-vedic-charcoal line-clamp-3">“{r.quote}”</p>}
                {r.productHandle && <div className="mt-auto pt-4"><ProductLink review={r} className="flex w-full" /></div>}
              </div>
            </li>
          ))}
        </SlideRow>
      )}

      {content.ctaLabel && content.ctaHref && (
        <div className="mt-8 text-center">
          <HomeCta href={content.ctaHref} variant="secondary">{content.ctaLabel}</HomeCta>
        </div>
      )}
    </HomeSection>
  );
};