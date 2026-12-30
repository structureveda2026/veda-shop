import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HomeSection, ScrollControls, SectionHeader } from './HomeSection';
import { HomeCta } from './HomeCta';
import { VideoFrame } from './VideoFrame';
import type { HomeVideo, SectionContent } from '../../services/homeService';

const VideoCard: React.FC<{ video: HomeVideo }> = ({ video }) => {
  const [playing, setPlaying] = useState(false);
  const productHref = video.productHandle ? `/products/${video.productHandle}` : undefined;

  return (
    <div className="snap-start shrink-0 w-[62%] sm:w-[230px] lg:w-[250px]">
      <VideoFrame
        id={video.id}
        title={video.title}
        poster={video.poster}
        sources={video.sources}
        embedUrl={video.embedUrl}
        fallbackHref={productHref ?? '/videos'}
        playing={playing}
        onPlay={() => setPlaying(true)}
      />
      <p className="mt-3 text-sm font-medium text-vedic-dark leading-snug">{video.title}</p>
      {productHref && (
        <Link to={productHref} className="mt-1 inline-block text-xs text-vedic-muted hover:text-vedic-goldDeep transition-colors line-clamp-1">
          {video.productTitle ? `Shop ${video.productTitle} →` : 'Shop this product →'}
        </Link>
      )}
    </div>
  );
};

/** "See It. Understand It. Choose Better." — horizontal video row. Hidden until at least one video exists. */
export const HomeVideoGrid: React.FC<{ content: SectionContent; videos: HomeVideo[] }> = ({ content, videos }) => {
  const rowRef = useRef<HTMLDivElement>(null);
  if (!videos.length) return null;

  return (
    <HomeSection id="shop-by-video" tone="ivory">
      <SectionHeader
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.description}
        align="left"
        action={<ScrollControls targetRef={rowRef} className="hidden md:flex" />}
      />
      <div ref={rowRef} className="flex gap-4 md:gap-6 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar -mx-4 px-4 scroll-px-4 sm:mx-0 sm:px-0 sm:scroll-px-0 pb-2">
        {videos.map((video) => (
          <VideoCard key={video.id} video={video} />
        ))}
      </div>
      {content.ctaLabel && content.ctaHref && (
        <div className="mt-10 text-center">
          <HomeCta href={content.ctaHref} variant="secondary">{content.ctaLabel}</HomeCta>
        </div>
      )}
    </HomeSection>
  );
};