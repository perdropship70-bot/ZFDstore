import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { formatUZS, pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import type { LocalizedText } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

export interface QuickViewProduct {
  name: LocalizedText;
  image: string;
  price: number;
  unit?: LocalizedText;
  quantity?: number;
}

export function ProductQuickViewModal({
  product,
  onClose,
}: {
  product: QuickViewProduct | null;
  onClose: () => void;
}) {
  const { lang, t } = useLang();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!product) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, onClose]);

  if (!product) return null;

  const unit = product.unit ? pickLoc(product.unit, lang) : '';
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-charcoal/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-quick-view-title"
        className="anim-modal-in relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-white/20"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute right-3 top-3 z-10 grid h-10 w-10 place-items-center rounded-full bg-white/95 text-charcoal shadow-card transition-all hover:scale-105 hover:bg-primary-50 hover:text-primary-600"
        >
          <X className="h-5 w-5" />
        </button>
        <SmartImage
          src={product.image}
          alt={pickLoc(product.name, lang)}
          className="aspect-[4/3] w-full object-cover"
        />
        <div className="p-6">
          <h2 id="product-quick-view-title" className="font-display text-xl font-extrabold text-charcoal">
            {pickLoc(product.name, lang)}
          </h2>
          {product.quantity !== undefined && (
            <p className="mt-2 text-sm font-medium text-ink/60">
              × {product.quantity} {unit}
            </p>
          )}
          <p className="mt-3 font-display text-2xl font-extrabold text-primary-600">
            {formatUZS(product.price * (product.quantity ?? 1), lang)}
          </p>
          {unit && <p className="mt-1 text-xs text-ink/50">/ {unit}</p>}
        </div>
      </div>
    </div>
  );
}
