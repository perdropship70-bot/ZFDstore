import {
  Cylinder,
  Droplets,
  Grid3X3,
  Hexagon,
  Home,
  Layers,
  LayoutGrid,
  Minus,
  Mountain,
  Package,
  PackageOpen,
  Paintbrush,
  Search,
  Shield,
  SlidersHorizontal,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { AnimatedDropdown, type DropdownOption } from '@/components/ui/AnimatedDropdown';
import { formatUZS, pickLoc } from '@/lib/format';
import { useReveal } from '@/lib/hooks';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Product } from '@/types/marketplace';

type SortKey = 'popular' | 'newest' | 'price_asc' | 'price_desc' | 'rating';

const ICON_MAP: Record<string, typeof Package> = {
  layers: Layers,
  'grid-3x3': Grid3X3,
  mountain: Mountain,
  hexagon: Hexagon,
  minus: Minus,
  cylinder: Cylinder,
  home: Home,
  shield: Shield,
  paintbrush: Paintbrush,
  wrench: Wrench,
  zap: Zap,
  droplets: Droplets,
};

export function Catalog({
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  onAdd,
  onOpen,
}: {
  filter: string;
  onFilterChange: (f: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onAdd: (p: Product, el: HTMLElement | null) => void;
  onOpen: (p: Product) => void;
}) {
  const { lang, t } = useLang();
  const { products, categories, sellers } = useMarketplace();
  const sectionRef = useReveal();

  const [sortBy, setSortBy] = useState<SortKey>('popular');
  const [sellerFilter, setSellerFilter] = useState<string>('all');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [maxPrice, setMaxPrice] = useState<number>(15_000_000);
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const sortOptions: DropdownOption<SortKey>[] = [
    { value: 'popular', label: t.sort_popular },
    { value: 'newest', label: t.sort_newest },
    { value: 'price_asc', label: t.sort_price_asc },
    { value: 'price_desc', label: t.sort_price_desc },
    { value: 'rating', label: t.sort_rating },
  ];

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const activeSellers = useMemo(
    () => sellers.filter((s) => s.status === 'active'),
    [sellers]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (!p.isActive) return false;
      if (filter !== 'all' && p.category !== filter) return false;
      if (sellerFilter !== 'all' && p.sellerId !== sellerFilter) return false;
      if (inStockOnly && p.stock <= 0) return false;
      if (p.price > maxPrice) return false;
      if (q) {
        const hay = [
          p.name.uz,
          p.name.ru,
          p.name.en,
          p.tagline.uz,
          p.tagline.ru,
          p.tagline.en,
          p.brand,
          p.sku,
          p.category,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') return b.addedAt - a.addedAt;
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'rating') return b.rating - a.rating;
      return b.sales - a.sales;
    });
  }, [products, filter, sellerFilter, inStockOnly, maxPrice, searchQuery, sortBy]);

  const resetFilters = () => {
    onFilterChange('all');
    onSearchChange('');
    setSellerFilter('all');
    setInStockOnly(false);
    setMaxPrice(15_000_000);
    setSortBy('popular');
  };

  return (
    <section id="catalog" ref={sectionRef} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-20 sm:px-6">
      <div className="reveal flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-primary-600">
            {t.catalog_eyebrow}
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
            {t.catalog_title}
          </h2>
          <p className="mt-2 max-w-lg text-ink/70">{t.catalog_sub}</p>
        </div>

        <button
          onClick={() => setShowFilters((v) => !v)}
          className={`flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold ring-1 transition-all ${
            showFilters
              ? 'bg-charcoal text-cream ring-charcoal'
              : 'bg-white text-charcoal ring-charcoal/10 hover:ring-primary-400'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" />
          {t.filter_toggle}
        </button>
      </div>

      {/* Inline Search + Sort bar */}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-primary-500" />
          <input
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.search_placeholder}
            className="w-full rounded-full bg-white py-3 pl-11 pr-10 text-sm font-medium text-charcoal shadow-card outline-none ring-1 ring-charcoal/10 transition-shadow focus:ring-2 focus:ring-primary-400"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink/40 hover:bg-cream hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <label className="hidden text-xs font-semibold uppercase tracking-wide text-ink/50 md:block">
            {t.filter_sort}:
          </label>
          <AnimatedDropdown
            value={sortBy}
            options={sortOptions}
            onChange={setSortBy}
            ariaLabel={t.filter_sort}
            className="w-full min-w-56 sm:w-56"
          />
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {showFilters && (
        <div className="anim-fade-up mt-4 grid gap-4 rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.filter_seller}
            </label>
            <AnimatedDropdown
              value={sellerFilter}
              onChange={setSellerFilter}
              ariaLabel={t.filter_seller}
              className="mt-2 w-full"
              options={[
                { value: 'all', label: t.filter_all_sellers },
                ...activeSellers.map((seller) => ({ value: seller.id, label: seller.name })),
              ]}
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.filter_max_price}: <span className="text-primary-600">{formatUZS(maxPrice, lang)}</span>
            </label>
            <input
              type="range"
              min={50000}
              max={15000000}
              step={50000}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="mt-3 w-full accent-primary-500"
            />
          </div>

          <div className="flex items-end">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-cream px-4 py-2.5 text-sm font-semibold text-charcoal ring-1 ring-charcoal/10">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="h-4 w-4 accent-primary-500"
              />
              {t.filter_in_stock}
            </label>
          </div>

          <div className="flex items-end justify-end">
            <button
              onClick={resetFilters}
              className="rounded-full border border-primary-300 px-4 py-2.5 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-50"
            >
              {t.filter_reset}
            </button>
          </div>
        </div>
      )}

      {/* 12 Category Pills (horizontally scrollable on mobile) */}
      <div className="rail mt-6 flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => onFilterChange('all')}
          className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
            filter === 'all'
              ? 'bg-primary-500 text-white shadow-card'
              : 'bg-white text-ink ring-1 ring-charcoal/5 hover:text-primary-600'
          }`}
        >
          <LayoutGrid className="h-4 w-4" />
          {t.cat_all}
        </button>
        {activeCategories.map((c) => {
          const Icon = ICON_MAP[c.icon] || Package;
          const active = filter === c.slug;
          return (
            <button
              key={c.slug}
              onClick={() => onFilterChange(c.slug)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-300 ${
                active
                  ? 'bg-primary-500 text-white shadow-card'
                  : 'bg-white text-ink ring-1 ring-charcoal/5 hover:text-primary-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              {pickLoc(c.name, lang)}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      <div
        key={`${filter}-${sortBy}`}
        className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      >
        {filtered.map((p, i) => (
          <ProductCard key={p.id} product={p} onAdd={onAdd} onOpen={onOpen} index={i} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="reveal mt-10 flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed border-primary-200 bg-white/60 px-6 py-16 text-center">
          <span className="grid h-16 w-16 place-items-center rounded-2xl bg-primary-100 text-primary-500">
            <PackageOpen className="h-8 w-8" />
          </span>
          <h3 className="font-display text-xl font-bold text-charcoal">{t.empty_catalog_title}</h3>
          <p className="max-w-sm text-sm leading-relaxed text-ink/60">{t.empty_catalog_text}</p>
          <button
            onClick={resetFilters}
            className="mt-2 rounded-full bg-primary-500 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
          >
            {t.filter_reset}
          </button>
        </div>
      )}

      {filtered.length > 0 && (
        <p className="mt-8 text-center text-sm text-ink/50">
          {filtered.length} {t.shown_count}
        </p>
      )}
    </section>
  );
}

export function NewArrivals({
  onAdd,
  onOpen,
}: {
  onAdd: (p: Product, el: HTMLElement | null) => void;
  onOpen: (p: Product) => void;
}) {
  const ref = useReveal();
  const { t } = useLang();
  const { products } = useMarketplace();
  const newest = useMemo(
    () =>
      [...products]
        .filter((p) => p.isActive)
        .sort((a, b) => b.addedAt - a.addedAt)
        .slice(0, 6),
    [products]
  );

  if (newest.length === 0) return null;

  return (
    <section
      id="new"
      ref={ref}
      className="bg-gradient-to-b from-transparent via-primary-50/60 to-transparent py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="reveal flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-widest text-primary-600">
              {t.arrivals_eyebrow}
            </p>
            <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
              {t.arrivals_title}
            </h2>
          </div>
          <button
            onClick={() => document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' })}
            className="btn-water-fill hidden shrink-0 items-center gap-1.5 rounded-full border border-primary-300 px-5 py-2.5 text-sm font-semibold text-primary-700 sm:flex"
          >
            {t.arrivals_all}
          </button>
        </div>

        <div className="rail reveal mt-8 flex snap-x gap-5 overflow-x-auto pb-4">
          {newest.map((p, i) => (
            <div key={p.id} className="w-72 shrink-0 snap-start">
              <ProductCard product={p} onAdd={onAdd} onOpen={onOpen} index={i} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
