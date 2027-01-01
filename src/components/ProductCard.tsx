import { Heart, ShoppingBag, Star } from 'lucide-react';
import { useRef } from 'react';
import { formatUZS, pickLoc } from '@/lib/format';
import { useReveal } from '@/lib/hooks';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Product } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

interface ProductCardProps {
  product: Product;
  onAdd: (p: Product, el: HTMLElement | null) => void;
  onOpen: (p: Product) => void;
  index?: number;
}

export function ProductCard({ product, onAdd, onOpen, index = 0 }: ProductCardProps) {
  const cardRef = useReveal<HTMLElement>();
  const imgRef = useRef<HTMLButtonElement>(null);
  const { lang, t } = useLang();
  const { favorites, toggleFavorite, showToast } = useMarketplace();
  const liked = favorites.includes(product.id);
  const name = pickLoc(product.name, lang);
  const unit = pickLoc(product.unit, lang);
  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <article
      ref={cardRef}
      className="reveal-card hover-shine group relative flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-charcoal/5 transition-all duration-300 hover:-translate-y-2 hover:shadow-card-hover"
      style={{ animationDelay: `${(index % 6) * 55}ms` }}
    >
      <button
        ref={imgRef}
        onClick={() => onOpen(product)}
        className="relative block aspect-[4/3] w-full overflow-hidden"
        aria-label={name}
      >
        <SmartImage
          src={product.images[0]}
          alt={name}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-charcoal/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {product.badge && (
            <span className="rounded-full bg-charcoal/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-cream backdrop-blur">
              {pickLoc(product.badge, lang)}
            </span>
          )}
          {discount > 0 && (
            <span className="rounded-full bg-primary-500 px-3 py-1 text-[11px] font-bold text-white">
              -{discount}%
            </span>
          )}
          {product.stock <= 0 && (
            <span className="rounded-full bg-red-600/90 px-3 py-1 text-[11px] font-bold text-white">
              {t.out_of_stock}
            </span>
          )}
        </div>
      </button>

      <button
        onClick={() => {
          const added = toggleFavorite(product.id);
          showToast(added ? t.added_fav : t.removed_fav);
        }}
        aria-label={t.favorites}
        className={`absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full backdrop-blur transition-all duration-300 ${
          liked ? 'bg-primary-500 text-white shadow-card' : 'bg-white/90 text-ink hover:bg-white'
        }`}
      >
        <Heart className={`h-4 w-4 transition-transform ${liked ? 'scale-110 fill-current' : ''}`} />
      </button>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-ink/60">
          <span className="flex items-center gap-1">
            <Star className="h-3.5 w-3.5 fill-primary-400 text-primary-400" />
            <b className="text-charcoal">{product.rating.toFixed(1)}</b>
            <span>({product.reviews})</span>
          </span>
          <span className="truncate font-medium text-ink/50">{product.brand}</span>
        </div>

        <button onClick={() => onOpen(product)} className="mt-1.5 text-left">
          <h3 className="font-display line-clamp-1 text-base font-bold text-charcoal transition-colors group-hover:text-primary-600">
            {name}
          </h3>
        </button>
        <p className="mt-0.5 line-clamp-1 text-sm text-ink/60">{pickLoc(product.tagline, lang)}</p>

        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="min-w-0">
            {product.oldPrice && (
              <p className="text-xs text-ink/40 line-through">{formatUZS(product.oldPrice, lang)}</p>
            )}
            <p className="font-display truncate text-base font-extrabold text-charcoal sm:text-lg">
              {formatUZS(product.price, lang)}
            </p>
            <p className="text-[11px] font-medium text-ink/50">/ {unit}</p>
          </div>
          <button
            onClick={() => onAdd(product, imgRef.current)}
            disabled={product.stock <= 0}
            aria-label={t.add_to_cart}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary-500 text-white shadow-card transition-all duration-300 hover:scale-110 hover:bg-primary-600 active:scale-95 disabled:cursor-not-allowed disabled:bg-charcoal/20"
          >
            <ShoppingBag className="h-5 w-5" />
          </button>
        </div>
      </div>
    </article>
  );
}
