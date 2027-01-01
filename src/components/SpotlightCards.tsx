import { Eye, Flame, Sparkles, TrendingUp } from 'lucide-react';
import { bestSeller, mostViewed, newest } from '@/data/products';
import { formatUZS, pickLoc } from '@/lib/format';
import { useReveal } from '@/lib/hooks';
import { useLang } from '@/lib/LangContext';
import type { Product } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

interface SpotlightCardsProps {
  products: Product[];
  onAdd: (p: Product, el: HTMLElement | null) => void;
  onOpen: (p: Product) => void;
}

export function SpotlightCards({ products, onAdd, onOpen }: SpotlightCardsProps) {
  const { lang, t } = useLang();
  const sectionRef = useReveal<HTMLElement>();
  const activeProducts = products.filter((p) => p.isActive);

  if (activeProducts.length === 0) return null;

  const config = [
    {
      pick: bestSeller,
      icon: Flame,
      label: t.spotlight_best,
      sub: t.spotlight_best_sub,
      accent: 'from-primary-500 to-primary-700',
    },
    {
      pick: mostViewed,
      icon: Eye,
      label: t.spotlight_trending,
      sub: t.spotlight_trending_sub,
      accent: 'from-charcoal to-ink',
    },
    {
      pick: newest,
      icon: Sparkles,
      label: t.spotlight_new,
      sub: t.spotlight_new_sub,
      accent: 'from-forest-500 to-forest-700',
    },
  ];

  return (
    <section ref={sectionRef} className="mx-auto max-w-7xl px-4 pt-20 sm:px-6">
      <div className="anim-fade-up flex items-end justify-between gap-4" style={{ animationDelay: '160ms' }}>
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-primary-600">
            {t.spotlight_eyebrow}
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
            {t.spotlight_title}
          </h2>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {config.map((c, i) => {
          const product = c.pick(activeProducts);
          if (!product) return null;
          const discount = product.oldPrice
            ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
            : 0;
          const Icon = c.icon;
          const name = pickLoc(product.name, lang);

          return (
            <article
              key={c.label}
              className="reveal reveal-card group relative flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-charcoal/5 transition-all duration-300 hover:-translate-y-2 hover:shadow-card-hover"
              style={{ animationDelay: `${280 + i * 120}ms` }}
            >
              <button
                onClick={() => onOpen(product)}
                className="relative block aspect-[16/10] w-full overflow-hidden"
                aria-label={name}
              >
                <SmartImage
                  src={product.images[0]}
                  alt={name}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <span
                  className={`absolute left-4 top-4 flex items-center gap-1.5 rounded-full bg-gradient-to-r ${c.accent} px-3.5 py-1.5 text-xs font-bold text-white shadow-card`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {c.label}
                </span>
                {discount > 0 && (
                  <span className="absolute right-4 top-4 rounded-full bg-white/95 px-3 py-1.5 text-xs font-bold text-primary-600 backdrop-blur">
                    -{discount}%
                  </span>
                )}
              </button>

              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{c.sub}</p>
                <button onClick={() => onOpen(product)} className="mt-1.5 text-left">
                  <h3 className="font-display line-clamp-1 text-lg font-bold text-charcoal transition-colors group-hover:text-primary-600">
                    {name}
                  </h3>
                </button>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink/60">
                  {pickLoc(product.tagline, lang)}
                </p>

                <div className="mt-4 flex flex-wrap gap-4 text-xs text-ink/60">
                  <span className="flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-primary-500" />
                    {product.sales.toLocaleString('ru-RU')} {t.sold}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5 text-forest-500" />
                    {Math.round(product.views / 1000)}k {t.views}
                  </span>
                </div>

                <div className="mt-auto flex items-end justify-between gap-3 pt-5">
                  <div>
                    {product.oldPrice && (
                      <p className="text-xs text-ink/40 line-through">
                        {formatUZS(product.oldPrice, lang)}
                      </p>
                    )}
                    <p className="font-display text-lg font-extrabold text-charcoal">
                      {formatUZS(product.price, lang)}
                      <span className="ml-1 text-xs font-medium text-ink/50">
                        /{pickLoc(product.unit, lang)}
                      </span>
                    </p>
                  </div>
                  <button
                    onClick={(e) => onAdd(product, e.currentTarget)}
                    disabled={product.stock <= 0}
                    className="shrink-0 rounded-full bg-primary-500 px-4 py-2.5 text-xs font-bold text-white transition-all duration-300 hover:scale-105 hover:bg-primary-600 active:scale-95 disabled:opacity-50"
                  >
                    {product.stock <= 0 ? t.out_of_stock : t.add_to_cart}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
