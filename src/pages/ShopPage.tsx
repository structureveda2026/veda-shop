import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MOCK_PRODUCTS } from '../data/products';
import { CATEGORIES } from '../data/categories';
import { ProductCard } from '../components/ProductCard';
import { FilterSidebar } from '../components/FilterSidebar';
import { MobileFilterDrawer } from '../components/MobileFilterDrawer';
import { Breadcrumb } from '../components/Breadcrumb';
import { getCatalogFacets, shortSubName } from '../lib/catalogFacets';
import { FilterState } from '../types/ecommerce';
import { Filter, SlidersHorizontal, Grid3x3, LayoutGrid, Sparkles, ShieldCheck, Truck, BadgeCheck, X } from 'lucide-react';

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`;

/**
 * /shop — the whole catalog in one filterable grid. Products come from the shared product list that Shopify fills
 * before the site renders (see <CatalogGate/> in App.tsx), and every filter option (categories, sub-collections,
 * price range, discounts, sort choices) is worked out from that same live list, so a change in Shopify shows up here
 * without touching this page.
 */
export const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const facets = useMemo(() => getCatalogFacets(), []);
  const urlCategory = searchParams.get('category') || 'all';

  const freshFilters = (category: string = 'all'): FilterState => ({
    category: category as FilterState['category'],
    priceRange: [0, facets.priceMax],
    minDiscount: 0,
    minRating: 0,
    inStockOnly: false,
    sortBy: 'bestselling',
  });

  const [filters, setFilters] = useState<FilterState>(() => freshFilters(urlCategory));
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [gridCols, setGridCols] = useState<3 | 4>(4);

  // The menu links to /shop?category=… — follow the address bar when it changes …
  useEffect(() => {
    setFilters((f) => (f.category === urlCategory ? f : { ...f, category: urlCategory as FilterState['category'], subcategory: undefined }));
  }, [urlCategory]);

  // … and keep the address bar in step with the chosen category, so the page can be shared or bookmarked.
  useEffect(() => {
    const current = filters.category && filters.category !== 'all' ? filters.category : '';
    if (current === (searchParams.get('category') || '')) return;
    const next = new URLSearchParams(searchParams);
    if (current) next.set('category', current);
    else next.delete('category');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.category]);

  const filteredProducts = useMemo(() => {
    return MOCK_PRODUCTS.filter((prod) => {
      if (filters.category && filters.category !== 'all' && prod.category !== filters.category) return false;
      if (filters.subcategory && prod.subcategory !== filters.subcategory) return false;
      if (prod.price > filters.priceRange[1]) return false;
      if (prod.discount < filters.minDiscount) return false;
      if (filters.inStockOnly && prod.stock <= 0) return false;
      return true;
    }).sort((a, b) => {
      switch (filters.sortBy) {
        case 'price-low-to-high':
          return a.price - b.price;
        case 'price-high-to-low':
          return b.price - a.price;
        case 'discount':
          return b.discount - a.discount;
        case 'rating':
          return b.rating - a.rating;
        case 'newest':
          return (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0);
        case 'bestselling':
          return (b.isBestseller ? 1 : 0) - (a.isBestseller ? 1 : 0);
        default:
          return 0;
      }
    });
  }, [filters]);

  const handleResetFilters = () => setFilters(freshFilters('all'));

  const activeCategory = filters.category && filters.category !== 'all' ? CATEGORIES.find((c) => c.slug === filters.category) : undefined;
  const activeSub = activeCategory?.subcategories.find((s) => s.slug === filters.subcategory);

  // Removable chips for everything currently narrowing the list.
  const chips: { key: string; label: string; clear: () => void }[] = [];
  if (activeCategory) chips.push({ key: 'cat', label: activeCategory.name, clear: () => setFilters({ ...filters, category: 'all', subcategory: undefined }) });
  if (activeSub) chips.push({ key: 'sub', label: shortSubName(activeSub.name, activeCategory?.name ?? ''), clear: () => setFilters({ ...filters, subcategory: undefined }) });
  if (filters.priceRange[1] < facets.priceMax) chips.push({ key: 'price', label: `Up to ${inr(filters.priceRange[1])}`, clear: () => setFilters({ ...filters, priceRange: [0, facets.priceMax] }) });
  if (filters.minDiscount > 0) chips.push({ key: 'disc', label: `${filters.minDiscount}% off & above`, clear: () => setFilters({ ...filters, minDiscount: 0 }) });
  if (filters.inStockOnly) chips.push({ key: 'stock', label: 'In stock only', clear: () => setFilters({ ...filters, inStockOnly: false }) });

  const sortOptions: { value: FilterState['sortBy']; label: string }[] = [
    { value: 'bestselling', label: 'Best Selling' },
    ...(facets.hasNewArrivals ? [{ value: 'newest' as const, label: 'New Arrivals' }] : []),
    { value: 'price-low-to-high', label: 'Price: Low to High' },
    { value: 'price-high-to-low', label: 'Price: High to Low' },
    ...(facets.discountSteps.length > 0 ? [{ value: 'discount' as const, label: 'Biggest Discount' }] : []),
    ...(facets.hasRatings ? [{ value: 'rating' as const, label: 'Highest Rated' }] : []),
  ];

  const title = activeSub ? activeSub.name : activeCategory ? activeCategory.name : 'Sacred Spiritual Goods & Remedies';

  return (
    <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 pt-2 pb-14 space-y-5">
      <Breadcrumb items={activeCategory ? [{ label: 'Shop', path: '/shop' }, { label: activeCategory.name }] : [{ label: 'Shop All Spiritual Products' }]} />

      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-vedic-gold text-vedic-dark px-6 py-5 md:px-10 md:py-6 shadow-card">
        <div className="absolute -right-16 -top-20 w-72 h-72 rounded-full bg-white/15" aria-hidden="true" />
        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] text-vedic-maroon bg-white/60 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" /> {activeCategory ? 'Collection' : 'Complete Spiritual Catalog'}
            </span>
            <h1 className="font-serif font-extrabold text-2xl md:text-3xl leading-tight">{title}</h1>
            <p className="text-xs md:text-sm text-vedic-dark/80 max-w-2xl">
              {activeCategory?.description ||
                'Authentic Rudraksha, gemstones, energy bracelets, yantras and puja essentials — every piece certified for authenticity and energized before it ships.'}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 pt-1 text-[11px] md:text-xs font-bold text-vedic-dark/90">
              <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4" /> Lab Certified</span>
              <span className="flex items-center gap-1.5"><BadgeCheck className="w-4 h-4" /> Energized in Kashi</span>
              <span className="flex items-center gap-1.5"><Truck className="w-4 h-4" /> Free Shipping Pan India</span>
            </div>
          </div>
          <div className="shrink-0 flex md:flex-col items-baseline md:items-end gap-2 md:gap-0 md:text-right">
            <span className="font-serif font-extrabold text-3xl md:text-4xl leading-none">{filteredProducts.length}</span>
            <span className="text-xs font-bold text-vedic-dark/80">{filteredProducts.length === 1 ? 'Authentic Item' : 'Authentic Items'}</span>
          </div>
        </div>
      </div>

      {/* Sidebar + products */}
      <div className="grid grid-cols-1 md:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)] gap-5 xl:gap-8 items-start">
        {/* Desktop filters — stay in view while the grid scrolls */}
        <aside className="hidden md:block md:sticky md:top-[12.5rem] md:max-h-[calc(100vh-13.5rem)] md:overflow-y-auto no-scrollbar rounded-2xl">
          <FilterSidebar filters={filters} onChange={setFilters} onReset={handleResetFilters} />
        </aside>

        <div className="min-w-0 space-y-4">
          {/* Sort & layout bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 rounded-2xl border border-vedic-gold/25 shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => setIsMobileFilterOpen(true)}
                className="md:hidden flex items-center gap-2 text-xs font-bold text-vedic-maroon bg-vedic-ivory px-4 py-2 rounded-xl border border-vedic-gold/40"
              >
                <Filter className="w-4 h-4 text-vedic-goldDeep" /> Filters
              </button>
              <p className="text-xs md:text-sm text-vedic-muted">
                Showing <span className="font-extrabold text-vedic-dark">{filteredProducts.length}</span> of {facets.total} items
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden lg:flex items-center gap-1.5" role="group" aria-label="Grid layout">
                {([3, 4] as const).map((n) => (
                  <button
                    key={n}
                    onClick={() => setGridCols(n)}
                    aria-pressed={gridCols === n}
                    title={`${n} columns`}
                    className={`p-2 rounded-lg border transition-colors ${
                      gridCols === n ? 'bg-vedic-maroon text-vedic-dark border-vedic-maroon' : 'bg-vedic-ivory text-vedic-muted border-vedic-gold/30 hover:border-vedic-gold'
                    }`}
                  >
                    {n === 3 ? <Grid3x3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="text-xs text-vedic-muted font-semibold hidden sm:inline">Sort by</span>
                <select
                  value={filters.sortBy}
                  onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as FilterState['sortBy'] })}
                  className="text-xs font-bold bg-vedic-ivory border border-vedic-gold/40 rounded-xl px-3 py-2 text-vedic-dark focus:outline-none focus:border-vedic-maroon cursor-pointer"
                >
                  {sortOptions.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {/* Active filters */}
          {chips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((c) => (
                <button
                  key={c.key}
                  onClick={c.clear}
                  className="inline-flex items-center gap-1.5 pl-3 pr-2 py-1 rounded-full bg-vedic-gold/25 border border-vedic-gold/60 text-[11px] font-bold text-vedic-dark hover:bg-vedic-gold/40 transition-colors"
                >
                  {c.label} <X className="w-3.5 h-3.5" aria-label="Remove filter" />
                </button>
              ))}
              <button onClick={handleResetFilters} className="text-[11px] font-bold text-vedic-maroon hover:underline px-1">
                Clear all
              </button>
            </div>
          )}

          {/* Product grid */}
          {filteredProducts.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center border border-vedic-gold/25 space-y-4">
              <div className="w-16 h-16 rounded-full bg-vedic-gold/20 flex items-center justify-center text-vedic-goldDeep mx-auto">
                <SlidersHorizontal className="w-8 h-8" />
              </div>
              <h3 className="font-serif font-bold text-lg text-vedic-dark">No Products Match Your Filters</h3>
              <p className="text-xs text-vedic-muted max-w-sm mx-auto">Try widening the price range or clearing a filter to see more of the collection.</p>
              <button
                onClick={handleResetFilters}
                className="bg-vedic-maroon text-vedic-dark px-6 py-2.5 rounded-full text-xs font-bold shadow-md hover:bg-vedic-maroonDark transition-colors"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div
              className={`grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 ${
                gridCols === 4 ? 'xl:grid-cols-4' : 'xl:grid-cols-3'
              } gap-3 sm:gap-4 xl:gap-6`}
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      <MobileFilterDrawer
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
      />
    </div>
  );
};