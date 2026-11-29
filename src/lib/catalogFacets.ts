import { MOCK_PRODUCTS } from '../data/products';
import { CATEGORIES } from '../data/categories';
import type { Product } from '../types/ecommerce';

/**
 * What the shop's filters can offer, worked out from the LIVE product list (Shopify once <CatalogGate/> has loaded it):
 * which categories / sub-collections actually have products, the real price range and the biggest discount.
 * Nothing here is hard-coded, so a new Shopify collection, price or sale shows up in the filters by itself.
 */
export interface CatalogFacets {
  total: number;
  categories: { slug: string; name: string; count: number }[];
  subcategoriesOf: (categorySlug: string) => { slug: string; name: string; count: number }[];
  /** Slider bounds, rounded to a friendly step. */
  priceMin: number;
  priceMax: number;
  priceStep: number;
  /** Discount thresholds worth offering (only those at least one product reaches). */
  discountSteps: number[];
  hasRatings: boolean;
  hasNewArrivals: boolean;
  hasBestsellers: boolean;
}

const DISCOUNT_STEPS = [10, 20, 30, 40, 50, 60];

export function getCatalogFacets(products: Product[] = MOCK_PRODUCTS): CatalogFacets {
  const counts = new Map<string, number>();
  const subCounts = new Map<string, number>();
  for (const p of products) {
    counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    if (p.subcategory) subCounts.set(`${p.category}/${p.subcategory}`, (subCounts.get(`${p.category}/${p.subcategory}`) ?? 0) + 1);
  }

  const categories = CATEGORIES.map((c) => ({ slug: c.slug as string, name: c.name, count: counts.get(c.slug) ?? 0 })).filter((c) => c.count > 0);

  const prices = products.map((p) => p.price).filter((n) => Number.isFinite(n) && n > 0);
  const rawMax = prices.length ? Math.max(...prices) : 5000;
  const rawMin = prices.length ? Math.min(...prices) : 0;
  const priceStep = rawMax <= 10000 ? 100 : rawMax <= 50000 ? 500 : 1000;
  const maxDiscount = products.reduce((m, p) => Math.max(m, p.discount || 0), 0);

  return {
    total: products.length,
    categories,
    subcategoriesOf: (categorySlug) =>
      (CATEGORIES.find((c) => c.slug === categorySlug)?.subcategories ?? [])
        .map((s) => ({ slug: s.slug, name: s.name, count: subCounts.get(`${categorySlug}/${s.slug}`) ?? 0 }))
        .filter((s) => s.count > 0),
    priceMin: Math.floor(rawMin / priceStep) * priceStep,
    priceMax: Math.max(priceStep, Math.ceil(rawMax / priceStep) * priceStep),
    priceStep,
    discountSteps: DISCOUNT_STEPS.filter((d) => d <= maxDiscount),
    hasRatings: products.some((p) => p.rating > 0),
    hasNewArrivals: products.some((p) => p.isNewArrival),
    hasBestsellers: products.some((p) => p.isBestseller),
  };
}

/** "1 Mukhi Rudraksha" → "1 Mukhi" inside the Rudraksha filter; "Ruby (Manik)" → "Ruby". Keeps chips short. */
export function shortSubName(name: string, categoryName: string): string {
  const noBrackets = name.replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
  const suffix = new RegExp(`\\s+${categoryName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  const short = noBrackets.replace(suffix, '').trim();
  return short || noBrackets || name;
}