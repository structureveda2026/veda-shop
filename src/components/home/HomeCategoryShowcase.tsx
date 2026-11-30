import React, { useMemo } from 'react';
import { HomeSection } from './HomeSection';
import type { SectionTone } from './HomeSection';
import { HomeCta } from './HomeCta';
import { HomeProductCard } from './HomeProductCard';
import { MOCK_PRODUCTS } from '../../data/products';
import { track } from '../../lib/analytics';
import type { Product } from '../../types/ecommerce';
import type { SectionContent } from '../../services/homeService';

interface HomeCategoryShowcaseProps {
  id: string;
  content: SectionContent;
  /** Category slug whose products to show (rudraksha, gemstones, bracelets, yantra). */
  category: string;
  tone?: SectionTone;
  limit?: number;
}

const score = (p: Product) =>
  (p.stock > 0 ? 1_000_000 : 0) + (p.isBestseller ? 100_000 : 0) + (p.isNewArrival ? 10_000 : 0) + p.reviewCount * p.rating;

/**
 * A compact category band for the home page: the band's own title / text / chips, then a few real products from that
 * category (live Shopify once the catalog has loaded) with the usual Add to Cart, and "View all" to the full list.
 * A band the admin marked "hidden" in Shopify renders nothing.
 */
export const HomeCategoryShowcase: React.FC<HomeCategoryShowcaseProps> = ({ id, content, category, tone = 'ivory', limit = 4 }) => {
  const products = useMemo(
    () => MOCK_PRODUCTS.filter((p) => p.category === category).sort((a, b) => score(b) - score(a)).slice(0, limit),
    [category, limit]
  );

  if (content.status === 'hidden') return null;

  const viewAll = `/shop?category=${category}`;

  return (
    <HomeSection id={id} tone={tone} className="[&>div]:!py-8 md:[&>div]:!py-10">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 mb-5 md:mb-6">
        <div className="max-w-2xl">
          {content.eyebrow && (
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-vedic-goldDeep mb-2">{content.eyebrow}</p>
          )}
          <h2 className="font-serif font-semibold text-2xl md:text-4xl leading-tight text-vedic-dark">{content.title}</h2>
          {content.description && <p className="mt-2 text-sm md:text-base leading-relaxed text-vedic-muted">{content.description}</p>}
          {content.highlights.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {content.highlights.map((item) => (
                <li key={item} className="rounded-full border border-vedic-gold/50 bg-white px-3 py-1 text-xs font-medium text-vedic-charcoal">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {content.secondaryLabel && content.secondaryHref && (
            <HomeCta href={content.secondaryHref} variant="secondary" className="!py-2.5 !px-5" onClick={() => track('finder_start', { from: id })}>
              {content.secondaryLabel}
            </HomeCta>
          )}
          <HomeCta href={viewAll} variant="primary" arrow className="!py-2.5 !px-5" onClick={() => track('category_click', { category: id, cta: 'view_all' })}>
            View all
          </HomeCta>
        </div>
      </div>

      {products.length > 0 ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-5">
          {products.map((product) => (
            <HomeProductCard key={product.id} product={product} compact hideBadges={['Bestseller']} />
          ))}
        </div>
      ) : (
        <p className="text-sm text-vedic-muted">Products are loading — or coming soon.</p>
      )}
    </HomeSection>
  );
};