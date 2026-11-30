/**
 * Rating + review count come from two Shopify product metafields (namespace `custom`), set per product in Shopify admin:
 *   custom.rating        – Decimal, e.g. 4.8  (0–5)
 *   custom.review_count  – Integer, e.g. 128  (how many people reviewed)
 * Missing / invalid values mean "no reviews yet" (0 / 0), which hides the stars on cards.
 */
export const REVIEW_METAFIELD_KEYS = ['rating', 'review_count'];

export function reviewsFromMetafields(mf: Record<string, string | undefined>): { rating: number; reviewCount: number } {
  const rating = parseFloat(mf.rating ?? '');
  const count = parseInt(mf.review_count ?? '', 10);
  const reviewCount = Number.isFinite(count) && count > 0 ? count : 0;
  const safeRating = Number.isFinite(rating) && rating > 0 ? Math.min(5, Math.round(rating * 10) / 10) : 0;
  return { rating: reviewCount > 0 ? safeRating : 0, reviewCount };
}