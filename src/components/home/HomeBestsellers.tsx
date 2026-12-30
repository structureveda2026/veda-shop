import React, { useRef, useState } from 'react';
import { LayoutGrid } from 'lucide-react';
import { HomeSection, SectionHeader } from './HomeSection';
import { HomeCta } from './HomeCta';
import { HomeProductCard } from './HomeProductCard';
import { CategoryPicture } from './CategoryMark';
import { SlideRow } from './SlideRow';
import { track } from '../../lib/analytics';
import type { BestsellerGroup, SectionContent } from '../../services/homeService';

const SLIDE = 'snap-start shrink-0 w-[46%] sm:w-[31%] lg:w-[calc(25%-15px)]';

/** Bestsellers: a circle for each category picks what the slider below shows. */
export const HomeBestsellers: React.FC<{ content: SectionContent; groups: BestsellerGroup[]; loading: boolean }> = ({ content, groups, loading }) => {
  const [active, setActive] = useState('');
  const tabsRef = useRef<HTMLDivElement>(null);
  if (!groups.length && !loading) return null;

  const current = groups.find((g) => g.key === active) ?? groups[0];

  const onKeyDown = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!step || !current) return;
    e.preventDefault();
    const next = (groups.indexOf(current) + step + groups.length) % groups.length;
    setActive(groups[next].key);
    tabsRef.current?.querySelectorAll<HTMLButtonElement>('[role=tab]')[next]?.focus();
  };

  return (
    <HomeSection id="most-loved" tone="white">
      <SectionHeader title={content.title} eyebrow={content.eyebrow} description={content.description} className="mb-7 md:mb-9" />

      {groups.length > 2 && (
        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Bestsellers by category"
          onKeyDown={onKeyDown}
          className="flex gap-4 sm:gap-7 lg:gap-9 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pt-1.5 pb-5 md:pb-7 [&>*:first-child]:ml-auto [&>*:last-child]:mr-auto"
        >
          {groups.map((g) => {
            const on = g === current;
            return (
              <button
                key={g.key || 'all'}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="bestsellers-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => {
                  setActive(g.key);
                  track('category_click', { category: g.key || 'all', source: 'home_bestsellers' });
                }}
                className="group shrink-0 w-[74px] sm:w-[92px] flex flex-col items-center gap-2.5 focus-visible:outline-none"
              >
                <span
                  className={`w-[70px] h-[70px] sm:w-[88px] sm:h-[88px] rounded-full border-2 flex items-center justify-center overflow-hidden transition-colors group-focus-visible:ring-2 group-focus-visible:ring-vedic-goldDeep group-focus-visible:ring-offset-2 ${
                    on ? 'bg-vedic-gold border-vedic-gold text-vedic-dark ring-2 ring-vedic-gold ring-offset-2' : 'bg-vedic-card border-vedic-gold/50 text-vedic-goldDeep group-hover:border-vedic-gold'
                  }`}
                >
                  <CategoryPicture
                    category={g.key}
                    logo={g.logo}
                    fallback={g.key ? undefined : <LayoutGrid className="w-7 h-7 sm:w-8 sm:h-8" strokeWidth={1.4} aria-hidden="true" />}
                  />
                </span>
                <span className={`text-[13px] sm:text-sm leading-tight text-center ${on ? 'font-bold text-vedic-dark' : 'font-medium text-vedic-charcoal'}`}>{g.title}</span>
              </button>
            );
          })}
        </div>
      )}

      <div id="bestsellers-panel" role={groups.length > 2 ? 'tabpanel' : undefined} aria-label={current?.title}>
        {current ? (
          <SlideRow key={current.key} label="Bestsellers">
            {current.products.map((product) => (
              <li key={product.id} className={SLIDE}>
                <HomeProductCard product={product} hideBadges={['Bestseller']} />
              </li>
            ))}
          </SlideRow>
        ) : (
          <div className="flex gap-3 md:gap-5 overflow-hidden" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => <div key={i} className={`${SLIDE} h-[380px] rounded-2xl bg-vedic-sand animate-pulse`} />)}
          </div>
        )}
      </div>

      {content.ctaLabel && content.ctaHref && (
        <div className="mt-8 md:mt-10 text-center">
          <HomeCta href={content.ctaHref} variant="gold">{content.ctaLabel}</HomeCta>
        </div>
      )}
    </HomeSection>
  );
};