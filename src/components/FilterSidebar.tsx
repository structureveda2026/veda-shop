import React, { useMemo } from 'react';
import { FilterState } from '../types/ecommerce';
import { getCatalogFacets, shortSubName } from '../lib/catalogFacets';
import { RotateCcw, SlidersHorizontal } from 'lucide-react';

interface FilterSidebarProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
  onReset: () => void;
}

const heading = 'text-[11px] font-extrabold text-vedic-dark uppercase tracking-[0.14em]';

/**
 * Shop filters. Everything offered here comes from the live catalog (see lib/catalogFacets.ts): only categories and
 * sub-collections that really have products, the real price range, and discount steps that products actually reach.
 */
export const FilterSidebar: React.FC<FilterSidebarProps> = ({ filters, onChange, onReset }) => {
  const facets = useMemo(() => getCatalogFacets(), []);
  const activeCategory = filters.category && filters.category !== 'all' ? filters.category : null;
  const subcategories = activeCategory ? facets.subcategoriesOf(activeCategory) : [];
  const priceMax = filters.priceRange[1];

  const setCategory = (slug: string) => onChange({ ...filters, category: slug as FilterState['category'], subcategory: undefined });

  return (
    <div className="bg-white rounded-2xl p-5 border border-vedic-gold/25 shadow-card space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-vedic-gold/20">
        <h3 className="font-serif font-bold text-base text-vedic-maroon flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-vedic-goldDeep" /> Filters
        </h3>
        <button onClick={onReset} className="text-xs text-vedic-muted hover:text-vedic-maroon flex items-center gap-1 font-semibold transition-colors">
          <RotateCcw className="w-3.5 h-3.5" /> Reset
        </button>
      </div>

      {/* Categories */}
      <div className="space-y-2">
        <h4 className={heading}>Categories</h4>
        <div className="space-y-0.5">
          {[{ slug: 'all', name: 'All Spiritual Items', count: facets.total }, ...facets.categories].map((cat) => {
            const selected = cat.slug === 'all' ? !activeCategory : activeCategory === cat.slug;
            return (
              <div key={cat.slug}>
                <button
                  onClick={() => setCategory(cat.slug)}
                  aria-pressed={selected}
                  className={`w-full flex items-center justify-between gap-2 text-left px-3 py-2 rounded-xl text-[13px] transition-colors ${
                    selected ? 'bg-vedic-maroon text-vedic-dark font-bold shadow-sm' : 'text-vedic-charcoal font-medium hover:bg-vedic-gold/15'
                  }`}
                >
                  <span className="truncate">{cat.name}</span>
                  <span className={`text-[11px] font-semibold tabular-nums ${selected ? 'text-white/80' : 'text-vedic-muted'}`}>{cat.count}</span>
                </button>

                {selected && cat.slug !== 'all' && subcategories.length > 0 && (
                  <div className="mt-1.5 mb-2 ml-3 pl-3 border-l-2 border-vedic-gold/50 flex flex-wrap gap-1.5">
                    {subcategories.map((s) => {
                      const on = filters.subcategory === s.slug;
                      return (
                        <button
                          key={s.slug}
                          onClick={() => onChange({ ...filters, subcategory: on ? undefined : s.slug })}
                          aria-pressed={on}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                            on ? 'bg-vedic-gold text-vedic-dark border-vedic-gold' : 'bg-vedic-ivory text-vedic-dark border-vedic-gold/30 hover:border-vedic-gold'
                          }`}
                        >
                          {shortSubName(s.name, cat.name)} <span className="opacity-60">{s.count}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Price */}
      <div className="space-y-2 pt-4 border-t border-vedic-gold/20">
        <div className="flex justify-between items-center">
          <h4 className={heading}>Max Price</h4>
          <span className="text-xs font-bold text-vedic-dark">Up to ₹{priceMax.toLocaleString('en-IN')}</span>
        </div>
        <input
          type="range"
          min={facets.priceMin}
          max={facets.priceMax}
          step={facets.priceStep}
          value={priceMax}
          onChange={(e) => onChange({ ...filters, priceRange: [0, Number(e.target.value)] })}
          aria-label="Maximum price"
          className="w-full accent-vedic-maroon cursor-pointer"
        />
        <div className="flex justify-between text-[10px] text-vedic-muted font-medium">
          <span>₹{facets.priceMin.toLocaleString('en-IN')}</span>
          <span>₹{facets.priceMax.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Discount — only shown when the store actually has discounted products */}
      {facets.discountSteps.length > 0 && (
        <div className="space-y-2 pt-4 border-t border-vedic-gold/20">
          <h4 className={heading}>Discount</h4>
          <div className="flex flex-wrap gap-1.5">
            {[0, ...facets.discountSteps].map((disc) => {
              const on = filters.minDiscount === disc;
              return (
                <button
                  key={disc}
                  onClick={() => onChange({ ...filters, minDiscount: disc })}
                  aria-pressed={on}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors ${
                    on ? 'bg-vedic-gold text-vedic-dark border-vedic-gold shadow-sm' : 'bg-vedic-ivory border-vedic-gold/30 text-vedic-dark hover:border-vedic-gold'
                  }`}
                >
                  {disc === 0 ? 'All' : `${disc}% & above`}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Availability */}
      <div className="pt-4 border-t border-vedic-gold/20">
        <label className="flex items-center justify-between gap-3 cursor-pointer text-[13px] font-semibold text-vedic-dark">
          <span>In stock only</span>
          <input
            type="checkbox"
            role="switch"
            checked={filters.inStockOnly}
            onChange={(e) => onChange({ ...filters, inStockOnly: e.target.checked })}
            className="h-5 w-9 appearance-none rounded-full bg-vedic-gold/30 checked:bg-vedic-maroon relative cursor-pointer transition-colors before:content-[''] before:absolute before:top-0.5 before:left-0.5 before:h-4 before:w-4 before:rounded-full before:bg-white before:shadow before:transition-transform checked:before:translate-x-4"
          />
        </label>
      </div>
    </div>
  );
};