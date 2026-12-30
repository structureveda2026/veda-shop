import React, { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { HomeSection, SectionHeader } from './HomeSection';
import { HomeCta, HomeLink } from './HomeCta';
import { CategoryMark } from './CategoryMark';
import { track } from '../../lib/analytics';
import type { HomeCategory, SectionContent } from '../../services/homeService';

const Tile: React.FC<{ category: HomeCategory }> = ({ category }) => {
  const [failed, setFailed] = useState(false);
  return (
    <HomeLink
      href={category.href}
      onClick={() => track('category_click', { category: category.key })}
      className="group relative flex items-center justify-center overflow-hidden rounded-2xl bg-vedic-charcoal aspect-[4/5] sm:aspect-[4/3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-vedic-goldDeep focus-visible:ring-offset-2"
    >
      {category.image && !failed ? (
        <img
          src={category.image}
          alt=""
          width={640}
          height={480}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <CategoryMark category={category.key} className="absolute inset-0 m-auto h-[92%] text-vedic-gold/25" />
      )}
      {category.image && !failed && <span className="absolute inset-0 bg-black/50 group-hover:bg-black/60 transition-colors" aria-hidden="true" />}
      <span className="relative flex flex-col items-center text-center px-3 sm:px-6">
        <h3 className="font-serif font-bold text-[26px] sm:text-4xl leading-[1.05] text-white">{category.title}</h3>
        {category.description && <span className="mt-2 text-[13px] sm:text-[15px] leading-snug text-white/90 max-w-[26ch]">{category.description}</span>}
        <span className="mt-3.5 sm:mt-5 inline-flex items-center gap-0.5 whitespace-nowrap text-[13px] sm:text-base font-bold text-vedic-gold group-hover:underline underline-offset-4">
          Explore Collection <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
        </span>
      </span>
    </HomeLink>
  );
};

/** "Explore Veda Store" — one tile per category from Shopify (`home_category`); a new category is a new entry, not new code. */
export const HomeCategoryGrid: React.FC<{ content: SectionContent; categories: HomeCategory[] }> = ({ content, categories }) => {
  const live = categories.filter((c) => c.status === 'live');
  if (!live.length) return null;
  return (
    <HomeSection id="explore" tone="white">
      <SectionHeader eyebrow={content.eyebrow} title={content.title} description={content.description} />
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 md:gap-5">
        {live.map((c) => <Tile key={c.id} category={c} />)}
      </div>
      {content.ctaLabel && content.ctaHref && (
        <div className="mt-10 text-center">
          <HomeCta href={content.ctaHref} variant="gold">{content.ctaLabel}</HomeCta>
        </div>
      )}
    </HomeSection>
  );
};