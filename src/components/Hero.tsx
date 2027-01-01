import { ArrowRight, HardHat, Sparkles, Star, Truck, Zap } from 'lucide-react';
import { heroCollageImages } from '@/data/seedData';
import { useLang } from '@/lib/LangContext';
import { SmartImage } from '@/components/ui/SmartImage';

function Headline({ text, delay = 0, className = '' }: { text: string; delay?: number; className?: string }) {
  return (
    <span className="block">
      {text.split('').map((ch, i) => (
        <span key={i} className={`anim-letter ${className}`} style={{ animationDelay: `${delay + i * 28}ms` }}>
          {ch === ' ' ? '\u00A0' : ch}
        </span>
      ))}
    </span>
  );
}

export function Hero({ onShop }: { onShop: () => void }) {
  const { t } = useLang();

  const marqueeItems = [
    t.marquee_1,
    t.marquee_2,
    t.marquee_3,
    t.marquee_4,
    t.marquee_5,
    t.marquee_6,
  ];

  return (
    <section id="home" className="relative overflow-hidden pt-28 sm:pt-32">
      {/* backdrop */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-100 via-cream to-forest-50" />
        <div className="absolute -right-40 -top-40 h-[560px] w-[560px] rounded-full bg-gradient-to-br from-primary-300/40 to-primary-500/20 blur-3xl" />
        <div className="absolute -bottom-52 -left-40 h-[520px] w-[520px] rounded-full bg-gradient-to-tr from-forest-200/50 to-primary-200/40 blur-3xl" />
      </div>

      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pb-20 sm:px-6 lg:grid-cols-2 lg:pb-28">
        {/* copy */}
        <div>
          <span className="anim-drop-down inline-flex items-center gap-2 rounded-full bg-white/85 px-4 py-1.5 text-sm font-semibold text-primary-700 shadow-card ring-1 ring-primary-200">
            <HardHat className="h-4 w-4" />
            {t.hero_tag}
          </span>

          <h1 className="font-display mt-5 text-4xl font-extrabold leading-[1.12] tracking-tight text-charcoal sm:text-5xl lg:text-6xl">
            <Headline text={t.hero_title_1} delay={80} />
            <span className="mt-1 block">
              <span className="anim-fade-up text-shimmer inline-block" style={{ animationDelay: '260ms' }}>
                {t.hero_title_2}
              </span>
            </span>
          </h1>

          <p className="anim-fade-up mt-5 max-w-lg text-base leading-relaxed text-ink/80 sm:text-lg" style={{ animationDelay: '260ms' }}>
            {t.hero_sub}
          </p>

          <div className="anim-fade-up mt-8 flex flex-wrap items-center gap-4" style={{ animationDelay: '380ms' }}>
            <button
              onClick={onShop}
              className="group flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3.5 font-semibold text-white shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-600"
            >
              {t.hero_cta}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
            <button
              onClick={() => document.querySelector('#deal')?.scrollIntoView({ behavior: 'smooth' })}
              className="btn-water-fill flex items-center gap-2 rounded-full bg-white/85 px-7 py-3.5 font-semibold text-charcoal ring-1 ring-charcoal/10 hover:-translate-y-0.5"
            >
              <Zap className="h-4 w-4 text-primary-500 transition-colors" />
              {t.hero_deals}
            </button>
          </div>

          <div className="anim-fade-up mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 text-sm" style={{ animationDelay: '520ms' }}>
            <span className="flex items-center gap-2">
              <span className="flex text-primary-500">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-current" />
                ))}
              </span>
              <b className="text-charcoal">4.9</b>
              <span className="text-ink/60">{t.hero_reviews}</span>
            </span>
            <span className="flex items-center gap-2 text-ink/70">
              <Truck className="h-4 w-4 text-forest-500" />
              {t.hero_delivery_note}
            </span>
          </div>
        </div>

        {/* floating collage */}
        <div className="relative mx-auto hidden h-[460px] w-full max-w-lg sm:block">
          <div
            className="anim-card-enter absolute right-0 top-2 h-64 w-64 overflow-hidden rounded-[2rem] rounded-tr-[6rem] shadow-card-hover"
            style={{ animationDelay: '120ms' }}
          >
            <SmartImage src={heroCollageImages[0]} alt={t.hero_title_1} className="h-full w-full object-cover" loading="eager" />
          </div>
          <div
            className="anim-card-enter absolute left-0 top-24 h-52 w-52 overflow-hidden rounded-[2rem] rounded-bl-[5rem] shadow-card-hover"
            style={{ animationDelay: '240ms' }}
          >
            <SmartImage src={heroCollageImages[1]} alt={t.nav_tools} className="h-full w-full object-cover" loading="eager" />
          </div>
          <div
            className="anim-card-enter absolute bottom-0 right-10 h-48 w-48 overflow-hidden rounded-[1.6rem] rounded-br-[4rem] shadow-card-hover"
            style={{ animationDelay: '360ms' }}
          >
            <SmartImage src={heroCollageImages[2]} alt={t.hero_title_2} className="h-full w-full object-cover" loading="eager" />
          </div>
          <div
            className="anim-fade-up absolute bottom-10 left-6 flex items-center gap-3 rounded-2xl bg-white/95 p-3 pr-5 shadow-card backdrop-blur"
            style={{ animationDelay: '480ms' }}
          >
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest-100 text-forest-600">
              <Truck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-charcoal">{t.hero_free_delivery}</p>
              <p className="text-xs text-ink/60">{t.hero_free_delivery_sub}</p>
            </div>
          </div>
          <div
            className="anim-fade-up absolute right-24 top-1/2 flex items-center gap-2 rounded-2xl bg-charcoal/95 px-4 py-2.5 text-cream shadow-card"
            style={{ animationDelay: '560ms' }}
          >
            <Star className="h-4 w-4 fill-primary-400 text-primary-400" />
            <span className="text-sm font-semibold">4.9 / 5 · GOST</span>
          </div>
        </div>
      </div>

      {/* marquee strip */}
      <div className="relative overflow-hidden bg-charcoal py-3.5">
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-2 px-4">
          {marqueeItems.map((item) => (
            <span key={item} className="flex items-center gap-3 text-sm font-semibold uppercase tracking-wider text-cream/90">
              <Sparkles className="h-4 w-4 text-primary-400" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
