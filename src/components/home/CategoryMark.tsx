import React, { useState } from 'react';
import { Drawing, type Motif } from '../blog/BlogCover';
import { CategoryArt } from './CategoryArt';


const MOTIF: Record<string, Motif> = {
  rudraksha: 'rudraksha',
  'rudraksha-kavach': 'rudraksha',
  gemstones: 'gem',
  yantra: 'yantra',
  bracelets: 'mala',
  mala: 'mala',
  'puja-kits': 'diya',
  'puja-samagri': 'diya',
};

/** Line drawing of a category in the current text colour. */
export const CategoryMark: React.FC<{ category: string; className?: string }> = ({ category, className = '' }) => (
  <svg viewBox="80 5 240 240" className={className} fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <Drawing motif={MOTIF[category] ?? 'lotus'} fill="none" />
  </svg>
);

/**
 * Picture that fills a category circle. The first one that exists wins:
 *   1. `logo` of the category's home_category entry in Shopify
 *   2. public/images/home/circles/<category>.png  (all.png for "All")
 *   3. the built-in drawing
 */
export const CategoryPicture: React.FC<{ category: string; logo?: string; fallback?: React.ReactNode }> = ({ category, logo, fallback }) => {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [logo, `/images/home/circles/${category || 'all'}.png`].find((s) => s && !failed.includes(s));
  if (src) {
    return <img src={src} alt="" draggable={false} onError={() => setFailed((prev) => [...prev, src])} className="w-full h-full object-cover" />;
  }
  return <>{fallback ?? <CategoryArt category={category} className="w-[84%] h-[84%]" />}</>;
};