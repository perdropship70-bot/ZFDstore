import { useState } from 'react';
import { pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import type { OrderItem } from '@/types/marketplace';
import { ProductQuickViewModal, type QuickViewProduct } from '@/components/ui/ProductQuickViewModal';
import { SmartImage } from '@/components/ui/SmartImage';

export function OrderItemsPreview({ items }: { items: OrderItem[] }) {
  const { lang } = useLang();
  const [selectedProduct, setSelectedProduct] = useState<QuickViewProduct | null>(null);

  return (
    <>
      <div className="flex min-w-0 flex-wrap gap-2">
        {items.map((item) => (
          <button
            key={item.productId}
            type="button"
            onClick={() =>
              setSelectedProduct({
                name: item.name,
                image: item.image,
                price: item.price,
                unit: item.unit,
                quantity: item.quantity,
              })
            }
            title={pickLoc(item.name, lang)}
            aria-label={`${pickLoc(item.name, lang)} × ${item.quantity}`}
            className="flex max-w-48 items-center gap-2 rounded-xl bg-cream px-2 py-1.5 text-left text-xs transition-all hover:scale-105 hover:bg-primary-50 hover:shadow-[0_8px_20px_rgba(249,115,22,0.16)]"
          >
            <SmartImage
              src={item.image}
              alt=""
              className="h-9 w-9 shrink-0 rounded-lg object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-charcoal">
                {pickLoc(item.name, lang)}
              </span>
              <span className="text-ink/50">× {item.quantity}</span>
            </span>
          </button>
        ))}
      </div>
      <ProductQuickViewModal product={selectedProduct} onClose={() => setSelectedProduct(null)} />
    </>
  );
}
