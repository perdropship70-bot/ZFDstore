import { useMemo } from 'react';
import { ProductCard } from '@/components/ProductCard';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Product } from '@/types/marketplace';

interface DealsPageProps {
  onAdd: (product: Product, element: HTMLElement | null) => void;
  onOpen: (product: Product) => void;
}

export function DealsPage({ onAdd, onOpen }: DealsPageProps) {
  const { t } = useLang();
  const { products } = useMarketplace();
  const discountedProducts = useMemo(
    () => products.filter((product) => product.isActive && product.oldPrice !== undefined && product.oldPrice > product.price),
    [products]
  );

  return (
    <main className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      <header className="mb-8 rounded-3xl bg-charcoal p-6 text-cream shadow-card sm:p-8">
        <p className="text-sm font-bold uppercase tracking-widest text-primary-400">{t.deal_tag}</p>
        <h1 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">{t.nav_deals}</h1>
        <p className="mt-2 text-sm text-cream/70">{t.deal_listing_sub}</p>
      </header>

      {discountedProducts.length === 0 ? (
        <div className="rounded-3xl bg-white p-8 text-center text-ink/60 shadow-card ring-1 ring-charcoal/5">
          {t.deal_empty}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {discountedProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              onAdd={onAdd}
              onOpen={onOpen}
              index={index}
            />
          ))}
        </div>
      )}
    </main>
  );
}
