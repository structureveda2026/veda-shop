import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { HomeCta, HomeLink } from './HomeCta';
import { track } from '../../lib/analytics';
import type { HomeBanner, SectionContent } from '../../services/homeService';

/** Banner height on [phones, larger screens]. */
const SIZES: Record<string, [string, string]> = {
  small: ['300px', '340px'],
  medium: ['420px', '460px'],
  large: ['500px', '600px'],
  full: ['calc(100svh - 230px)', 'calc(100svh - 170px)'],
};

function heights(size = 'medium'): [string, string] {
  const px = parseInt(size, 10);
  if (px >= 150 && px <= 1200) return [`${Math.min(px, Math.max(260, Math.round(px * 0.85)))}px`, `${px}px`];
  return SIZES[size.trim().toLowerCase()] ?? SIZES.medium;
}

const ALIGN = {
  left: 'text-center sm:text-left sm:mr-auto',
  center: 'text-center mx-auto',
  right: 'text-center sm:text-left sm:ml-auto',
};

const VEIL = {
  light: {
    left: 'bg-black/50 sm:bg-transparent sm:bg-gradient-to-r sm:from-black/75 sm:via-black/45 sm:to-black/5',
    center: 'bg-black/50',
    right: 'bg-black/50 sm:bg-transparent sm:bg-gradient-to-l sm:from-black/75 sm:via-black/45 sm:to-black/5',
  },
  dark: {
    left: 'bg-[#FBEBD0]/75 sm:bg-transparent sm:bg-gradient-to-r sm:from-[#FBEBD0] sm:via-[#FBEBD0]/70 sm:to-transparent',
    center: 'bg-[#FBEBD0]/75',
    right: 'bg-[#FBEBD0]/75 sm:bg-transparent sm:bg-gradient-to-l sm:from-[#FBEBD0] sm:via-[#FBEBD0]/70 sm:to-transparent',
  },
};

const Slide: React.FC<{ banner: HomeBanner; first: boolean; current: boolean; whole: boolean }> = ({ banner, first, current, whole }) => {
  const [failed, setFailed] = useState(false);
  const light = banner.textColor === 'light';
  const hasImage = Boolean(banner.image) && !failed;
  const showText = banner.showText || (!hasImage && Boolean(banner.title));
  // "First sentence. Second sentence." → the second one goes on its own line, in gold.
  const split = banner.title.match(/^(.+?[.!?])\s+(.+)$/);
  const Heading = first ? 'h1' : 'h2';

  const picture = hasImage && (
    <picture className="contents">
      {banner.mobileImage && <source media="(max-width: 639px)" srcSet={banner.mobileImage} />}
      <img
        src={banner.image}
        alt={showText ? '' : banner.title}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : 'auto'}
        decoding="async"
        draggable={false}
        onError={() => setFailed(true)}
        className={`object-cover ${whole ? '[grid-area:1/1] w-full h-auto min-h-full' : `absolute inset-0 w-full h-full ${banner.align === 'left' ? 'object-right' : banner.align === 'right' ? 'object-left' : 'object-center'}`}`}
      />
    </picture>
  );

  return (
    <div
      role="group"
      aria-roledescription="slide"
      aria-hidden={!current}
      className={`[grid-area:1/1] relative grid transition-[opacity,visibility] duration-700 motion-reduce:transition-none ${current ? 'opacity-100 visible z-[1]' : 'opacity-0 invisible'} ${
        light && !hasImage ? 'bg-vedic-charcoal' : 'bg-[#FBEBD0]'
      }`}
    >
      {!showText && banner.ctaHref ? (
        <HomeLink href={banner.ctaHref} ariaLabel={banner.ctaLabel || banner.title || 'Open'} className="[grid-area:1/1] grid" onClick={() => track('hero_cta_click', { cta: 'banner', label: banner.id })}>
          {picture}
        </HomeLink>
      ) : (
        picture
      )}
      {!showText && first && <h1 className="sr-only">{banner.title || 'Veda Store'}</h1>}

      {showText && (
        <>
          {hasImage && <div className={`absolute inset-0 ${VEIL[banner.textColor][banner.align]}`} aria-hidden="true" />}
          <div className="[grid-area:1/1] relative self-center w-full max-w-7xl mx-auto px-5 sm:px-10 lg:px-16 py-10">
            <div className={`max-w-xl ${ALIGN[banner.align]}`}>
              <Heading className={`font-serif font-bold text-[2.3rem] sm:text-5xl lg:text-[3.4rem] leading-[1.06] [text-wrap:balance] ${light ? 'text-white' : 'text-vedic-dark'}`}>
                {split ? (
                  <>
                    {split[1]} <span className={`sm:block ${light ? 'text-vedic-gold' : 'text-vedic-goldDeep'}`}>{split[2]}</span>
                  </>
                ) : (
                  banner.title
                )}
              </Heading>
              {banner.description && (
                <p className={`mt-4 text-[15px] sm:text-lg leading-relaxed ${light ? 'text-white/95' : 'text-vedic-charcoal'}`}>{banner.description}</p>
              )}
              <div className={`mt-6 sm:mt-7 flex flex-wrap gap-3 justify-center ${banner.align === 'center' ? '' : 'sm:justify-start'}`}>
                {banner.ctaLabel && banner.ctaHref && (
                  <HomeCta href={banner.ctaHref} variant="gold" onClick={() => track('hero_cta_click', { cta: 'primary', label: banner.ctaLabel })}>{banner.ctaLabel}</HomeCta>
                )}
                {banner.secondaryLabel && banner.secondaryHref && (
                  <HomeCta href={banner.secondaryHref} variant="light" onClick={() => track('hero_cta_click', { cta: 'secondary', label: banner.secondaryLabel })}>{banner.secondaryLabel}</HomeCta>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/**
 * Banner slider. The banners are `home_banner` entries in Shopify (add, reorder, hide); size and speed come from the `hero`
 * entry of `home_section`. It slides by itself, and waits while someone is pointing at it, using it, or prefers less motion.
 */
export const HomeHeroSection: React.FC<{ content: SectionContent; banners: HomeBanner[] }> = ({ content, banners }) => {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);

  const count = banners.length;
  const current = count ? index % count : 0;
  const seconds = content.autoplaySeconds ?? 6;
  const whole = content.bannerSize?.trim().toLowerCase() === 'auto';
  const [phone, desktop] = heights(content.bannerSize);
  const go = useCallback((step: number) => setIndex((i) => (((i % count) + step) + count) % count), [count]);

  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const slides = count > 1 && seconds > 0 && !calm;

  useEffect(() => {
    if (!slides || paused || held) return;
    const timer = window.setInterval(() => !document.hidden && go(1), Math.max(3, seconds) * 1000);
    return () => window.clearInterval(timer);
  }, [slides, paused, held, seconds, go, current]);

  const style = { '--phone': phone, '--desktop': desktop } as React.CSSProperties;
  const minHeight = whole ? '' : 'min-h-[var(--phone)] sm:min-h-[var(--desktop)]';
  if (!count) return <div className={`bg-vedic-sand ${minHeight || 'min-h-[300px]'}`} style={style} aria-hidden="true" />;

  const arrow =
    'hidden lg:flex absolute top-1/2 -translate-y-1/2 z-[2] w-11 h-11 items-center justify-center rounded-full bg-white/85 hover:bg-vedic-gold text-vedic-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep';

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Banners"
      style={style}
      className={`relative grid overflow-hidden [touch-action:pan-y] ${minHeight}`}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        const from = touch.current;
        touch.current = null;
        if (!from || count < 2) return;
        const dx = e.changedTouches[0].clientX - from.x;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - from.y)) go(dx < 0 ? 1 : -1);
      }}
    >
      {banners.map((b, i) => <Slide key={b.id} banner={b} first={i === 0} current={i === current} whole={whole} />)}

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Previous banner" className={`${arrow} left-3`}><ChevronLeft className="w-5 h-5" /></button>
          <button type="button" onClick={() => go(1)} aria-label="Next banner" className={`${arrow} right-3`}><ChevronRight className="w-5 h-5" /></button>
          <div className="absolute z-[2] bottom-2.5 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-black/45 px-1.5">
            {banners.map((b, i) => (
              <button key={b.id} type="button" onClick={() => setIndex(i)} aria-label={`Banner ${i + 1} of ${count}`} aria-current={i === current} className="p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-full">
                <span className={`block h-2 rounded-full transition-all ${i === current ? 'w-6 bg-vedic-gold' : 'w-2 bg-white'}`} />
              </button>
            ))}
            {slides && (
              <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? 'Start sliding' : 'Stop sliding'} className="p-1.5 text-white rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                {paused ? <Play className="w-3 h-3 fill-current" /> : <Pause className="w-3 h-3 fill-current" />}
              </button>
            )}
          </div>
        </>
      )}
    </section>
  );
};