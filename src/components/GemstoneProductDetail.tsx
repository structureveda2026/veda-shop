import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { fetchProductFacts, isShopifyEnabled, ShopifyProductFacts } from '../lib/shopify';
import { GEM_SPEC_FIELDS, GEM_SPEC_KEYS, parseBenefits, specValue } from '../lib/gemstoneSpecs';

interface GemstoneProductDetailProps {
  /** Shopify product handle. Without it (demo listings / Shopify off) the fallbacks below are shown. */
  productHandle?: string;
  title: string;
  /** The gemstone's name on the site (e.g. "Amethyst") — used for the "Gemstone" row when it isn't filled in. */
  gemstoneName: string;
  /** Shown when the product has no description / benefits of its own, or Shopify isn't connected. */
  fallbackDescription: string;
  fallbackBenefits: string[];
  /** Spec values shown only in demo mode (no Shopify product), keyed like the metafields: origin, treatment ... */
  fallbackSpecs?: Record<string, string | undefined>;
}

const ROW_SIZE = 3;

/**
 * "PRODUCT DETAIL" section under the gallery: description, benefit chips and the spec table.
 * Everything comes from the product in Shopify (description + custom.* metafields, see lib/gemstoneSpecs.ts),
 * so what the admin fills in appears automatically; any spec they leave empty shows "-".
 */
export const GemstoneProductDetail: React.FC<GemstoneProductDetailProps> = ({
  productHandle,
  title,
  gemstoneName,
  fallbackDescription,
  fallbackBenefits,
  fallbackSpecs,
}) => {
  const fromShopify = isShopifyEnabled() && Boolean(productHandle);
  // undefined = loading · null = no such product / request failed · object = its facts
  const [facts, setFacts] = useState<ShopifyProductFacts | null | undefined>(fromShopify ? undefined : null);

  useEffect(() => {
    if (!fromShopify || !productHandle) {
      setFacts(null);
      return;
    }
    let live = true;
    setFacts(undefined);
    fetchProductFacts(productHandle, GEM_SPEC_KEYS)
      .then((f) => live && setFacts(f))
      .catch(() => live && setFacts(null));
    return () => {
      live = false;
    };
  }, [productHandle, fromShopify]);

  const loading = fromShopify && facts === undefined;
  const mf = facts?.metafields ?? {};

  const valueFor = (key: string): string => {
    if (fromShopify && facts) {
      const own = specValue(mf[key]);
      if (own) return own;
      return key === 'gemstone' ? gemstoneName : '';
    }
    return key === 'gemstone' ? gemstoneName : specValue(fallbackSpecs?.[key]);
  };

  const description = (facts?.description || '').trim() || fallbackDescription;
  const benefits = parseBenefits(mf.benefits);
  const shownBenefits = benefits.length > 0 ? benefits : fallbackBenefits;

  const rows: typeof GEM_SPEC_FIELDS[] = [];
  for (let i = 0; i < GEM_SPEC_FIELDS.length; i += ROW_SIZE) rows.push(GEM_SPEC_FIELDS.slice(i, i + ROW_SIZE));

  return (
    <section className="mb-12" aria-label="Product detail">
      <div className="bg-vedic-beige/60 rounded-t-2xl px-5 md:px-8 py-3 border border-b-0 border-vedic-gold/20">
        <h2 className="text-base md:text-xl text-vedic-dark">
          <span className="font-bold uppercase tracking-wide">Product Detail :</span> <span>{title}</span>
        </h2>
      </div>

      <div className="bg-white rounded-b-2xl border border-vedic-gold/20 shadow-card px-5 md:px-8 pt-5 pb-6 space-y-5">
        {loading ? (
          <div className="space-y-2 animate-pulse" aria-busy="true">
            <div className="h-3.5 rounded bg-vedic-beige w-full" />
            <div className="h-3.5 rounded bg-vedic-beige w-4/5" />
          </div>
        ) : (
          <p className="text-sm md:text-[15px] text-vedic-charcoal leading-relaxed">{description}</p>
        )}

        {!loading && shownBenefits.length > 0 && (
          <ul className="flex flex-wrap gap-x-7 gap-y-2">
            {shownBenefits.map((benefit) => (
              <li key={benefit} className="flex items-center gap-2 text-sm font-semibold text-vedic-dark">
                <CheckCircle2 className="w-4 h-4 text-vedic-gold shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>
        )}

        <div className="rounded-2xl border border-vedic-gold/25 overflow-hidden">
          {rows.map((row, rowIndex) => (
            <dl
              key={rowIndex}
              className={`grid grid-cols-1 md:grid-cols-3 ${rowIndex % 2 === 1 ? 'bg-vedic-ivory' : 'bg-white'}`}
            >
              {row.map((field) => {
                const value = valueFor(field.key);
                return (
                  <div key={field.key} className="flex items-start gap-2 px-5 py-3 text-sm">
                    <dt className="w-[8.5rem] shrink-0 font-bold text-vedic-dark">{field.label}</dt>
                    <span className="text-vedic-dark" aria-hidden="true">:</span>
                    <dd className="min-w-0 break-words text-vedic-charcoal">
                      {loading ? <span className="inline-block h-3.5 w-24 rounded bg-vedic-beige animate-pulse align-middle" /> : value || '-'}
                    </dd>
                  </div>
                );
              })}
            </dl>
          ))}
        </div>
      </div>
    </section>
  );
};