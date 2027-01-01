import { ArrowRight, Quote, Star, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { seedTestimonials } from '@/data/seedData';
import { formatUZS, pickLoc } from '@/lib/format';
import { useCountdown, useReveal } from '@/lib/hooks';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Product, Testimonial } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

const FEEDBACK_STORAGE_KEY = 'qb_customer_feedback_v1';

interface SavedFeedback {
  name: string;
  city: string;
  text: string;
  rating: number;
}

function isSavedFeedback(value: unknown): value is SavedFeedback {
  if (!value || typeof value !== 'object') return false;
  return (
    'name' in value &&
    typeof value.name === 'string' &&
    'city' in value &&
    typeof value.city === 'string' &&
    'text' in value &&
    typeof value.text === 'string' &&
    'rating' in value &&
    typeof value.rating === 'number' &&
    Number.isInteger(value.rating) &&
    value.rating >= 0 &&
    value.rating <= 5
  );
}

export function DealBlock({
  onOpen,
  onShowDeals,
}: {
  onOpen: (p: Product) => void;
  onShowDeals: () => void;
}) {
  const ref = useReveal();
  const { lang, t } = useLang();
  const { products } = useMarketplace();
  const [activeIndex, setActiveIndex] = useState(0);
  const swipeStartX = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const target = useMemo(() => Date.now() + 1000 * 60 * 60 * 37, []);
  const cd = useCountdown(target);

  const discountedProducts = useMemo(
    () => products.filter((p) => p.isActive && p.oldPrice !== undefined && p.oldPrice > p.price),
    [products]
  );

  useEffect(() => {
    if (discountedProducts.length < 2) return;
    const timerId = window.setInterval(
      () => setActiveIndex((index) => (index + 1) % discountedProducts.length),
      5000
    );
    return () => window.clearInterval(timerId);
  }, [discountedProducts.length]);

  if (discountedProducts.length === 0) return null;
  const deal = discountedProducts[activeIndex % discountedProducts.length];
  if (!deal) return null;
  const oldPrice = deal.oldPrice ?? deal.price;
  const pct = Math.round(((oldPrice - deal.price) / oldPrice) * 100);
  const shiftDeal = (direction: -1 | 1) => {
    setActiveIndex((index) => (index + direction + discountedProducts.length) % discountedProducts.length);
  };

  const cells = [
    { v: cd.days, l: t.deal_days },
    { v: cd.hours, l: t.deal_hrs },
    { v: cd.minutes, l: t.deal_min },
    { v: cd.seconds, l: t.deal_sec },
  ];

  return (
    <section id="deal" ref={ref} className="scroll-mt-24 px-4 py-20 sm:px-6">
      <div className="reveal mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] bg-charcoal shadow-card-hover">
        <div className="grid items-center gap-10 p-8 sm:p-12 lg:grid-cols-2 lg:p-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-500/15 px-4 py-1.5 text-sm font-bold text-primary-400 ring-1 ring-primary-500/40">
              <Timer className="h-4 w-4" />
              {t.deal_tag}
            </span>
            <div key={deal.id} className="anim-deal-copy" aria-live="polite" aria-atomic="true">
              <h2 className="font-display mt-5 text-3xl font-extrabold leading-tight tracking-tight text-cream sm:text-4xl lg:text-5xl">
                {pickLoc(deal.name, lang)} —{' '}
                <span className="text-primary-400">-{pct}%</span>
              </h2>
              <p className="mt-4 max-w-md leading-relaxed text-cream/70">
                {pickLoc(deal.description, lang)}
              </p>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              {cells.map((c) => (
                <div
                  key={c.l}
                  className="w-[74px] rounded-2xl bg-white/10 py-3 text-center backdrop-blur ring-1 ring-white/15"
                >
                  <p key={c.v} className="anim-bounce-in font-display text-2xl font-extrabold text-cream">
                    {String(c.v).padStart(2, '0')}
                  </p>
                  <p className="mt-0.5 text-xs uppercase tracking-wide text-cream/60">{c.l}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                onClick={onShowDeals}
                className="flex items-center gap-2 rounded-full bg-primary-500 px-7 py-3.5 font-semibold text-white shadow-[0_8px_24px_rgba(249,115,22,0.24)] transition-all hover:scale-105 hover:bg-primary-600 hover:shadow-[0_12px_30px_rgba(249,115,22,0.34)]"
              >
                {t.deal_cta}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                key={`${deal.id}-price`}
                className="anim-deal-copy text-left font-display text-xl font-extrabold text-cream hover:text-primary-300"
                onClick={() => onOpen(deal)}
              >
                {formatUZS(deal.price, lang)}
                {oldPrice > deal.price && (
                  <span className="ml-2 block text-sm font-medium text-cream/40 line-through sm:inline">
                    {formatUZS(oldPrice, lang)}
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="relative">
            <button
              key={`${deal.id}-image`}
              type="button"
              onClick={() => {
                if (suppressClick.current) {
                  suppressClick.current = false;
                  return;
                }
                onOpen(deal);
              }}
              onPointerDown={(event) => {
                if (event.pointerType !== 'mouse' || event.button === 0) {
                  swipeStartX.current = event.clientX;
                  event.currentTarget.setPointerCapture(event.pointerId);
                }
              }}
              onPointerUp={(event) => {
                if (swipeStartX.current === null) return;
                const distance = event.clientX - swipeStartX.current;
                swipeStartX.current = null;
                if (Math.abs(distance) < 45 || discountedProducts.length < 2) return;
                suppressClick.current = true;
                shiftDeal(distance < 0 ? 1 : -1);
              }}
              onPointerCancel={() => {
                swipeStartX.current = null;
              }}
              onWheel={(event) => {
                if (
                  discountedProducts.length > 1 &&
                  Math.abs(event.deltaX) > 25 &&
                  Math.abs(event.deltaX) > Math.abs(event.deltaY)
                ) {
                  shiftDeal(event.deltaX > 0 ? 1 : -1);
                }
              }}
              aria-label={pickLoc(deal.name, lang)}
              className="relative block w-full touch-pan-y overflow-hidden rounded-3xl"
            >
              <SmartImage
                src={deal.images[0]}
                alt={pickLoc(deal.name, lang)}
                className="anim-deal-image aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl"
              />
            </button>
            <span key={`${deal.id}-discount`} className="anim-deal-copy absolute -right-3 -top-3 grid h-20 w-20 rotate-12 place-items-center rounded-full bg-primary-500 font-display text-lg font-extrabold text-white shadow-card-hover">
              -{pct}%
            </span>
          </div>
        </div>
        {discountedProducts.length > 1 && (
          <div aria-hidden="true" className="flex justify-center gap-2 pb-6">
            {discountedProducts.map((product, index) => (
              <span
                key={product.id}
                className={`h-2.5 rounded-full transition-all ${
                  index === activeIndex ? 'w-8 bg-primary-500' : 'w-2.5 bg-cream/30 hover:bg-cream/60'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Testimonials() {
  const ref = useReveal();
  const { lang, t } = useLang();
  const [submittedTestimonials, setSubmittedTestimonials] = useState<Testimonial[]>([]);
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const text = (uz: string, ru: string, en: string) => (lang === 'ru' ? ru : lang === 'en' ? en : uz);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || !parsed.every(isSavedFeedback)) {
        console.error('Saved customer feedback has an invalid format.');
        return;
      }
      setSubmittedTestimonials(
        parsed.map((review) => ({
          name: review.name,
          city: { uz: review.city, ru: review.city, en: review.city },
          role: { uz: 'Mijoz', ru: 'Клиент', en: 'Customer' },
          text: { uz: review.text, ru: review.text, en: review.text },
          rating: review.rating,
        }))
      );
    } catch (error) {
      console.error('Unable to load saved customer feedback.', error);
    }
  }, []);

  const topTestimonials = useMemo(
    () =>
      [...submittedTestimonials.filter((review) => review.rating > 0), ...seedTestimonials]
        .sort((a, b) => b.rating - a.rating)
        .slice(0, 4),
    [submittedTestimonials]
  );

  const submitFeedback = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = name.trim();
    const trimmedText = reviewText.trim();
    if (!trimmedName || !trimmedText) return;

    const review: Testimonial = {
      name: trimmedName,
      city: { uz: city.trim() || 'O‘zbekiston', ru: city.trim() || 'Узбекистан', en: city.trim() || 'Uzbekistan' },
      role: { uz: 'Mijoz', ru: 'Клиент', en: 'Customer' },
      text: { uz: trimmedText, ru: trimmedText, en: trimmedText },
      rating: 0,
    };
    const nextTestimonials = [review, ...submittedTestimonials];
    const savedReviews: SavedFeedback[] = nextTestimonials.map((item) => ({
      name: item.name,
      city: item.city.uz,
      text: item.text.uz,
      rating: item.rating,
    }));

    let saveError: unknown;
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(savedReviews));
    } catch (error) {
      saveError = error;
      console.error('Unable to save customer feedback.', error);
    }

    setSubmittedTestimonials(nextTestimonials);
    setName('');
    setCity('');
    setReviewText('');
    setFormMessage(
      saveError
        ? text('Fikringiz qo‘shildi, lekin bu qurilmada saqlanmadi.', 'Отзыв добавлен, но не сохранен на устройстве.', 'Your review was added but could not be saved on this device.')
        : text('Fikringiz uchun rahmat!', 'Спасибо за ваш отзыв!', 'Thank you for your feedback!')
    );
  };

  return (
    <section id="testimonials" ref={ref} className="scroll-mt-24 bg-forest-900 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="reveal text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-primary-400">
            {t.reviews_eyebrow}
          </p>
          <h2 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-cream sm:text-4xl">
            {t.reviews_title}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {topTestimonials.map((tst, i) => (
            <figure
              key={`${tst.name}-${i}`}
              className="reveal flex flex-col rounded-3xl bg-forest-800/70 p-6 ring-1 ring-white/10 backdrop-blur transition-all duration-300 hover:-translate-y-2 hover:bg-forest-800"
              style={{ '--reveal-delay': `${i * 80}ms` } as React.CSSProperties}
            >
              <Quote className="h-7 w-7 text-primary-400" />
              <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-cream/85">
                {pickLoc(tst.text, lang)}
              </blockquote>
              <figcaption className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                <div>
                  <p className="text-sm font-bold text-cream">{tst.name}</p>
                  <p className="text-xs text-cream/50">
                    {pickLoc(tst.role, lang)} · {pickLoc(tst.city, lang)}
                  </p>
                </div>
                <span className="flex text-primary-400">
                  {[...Array(tst.rating)].map((_, j) => (
                    <Star key={j} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="mx-auto mt-12 max-w-3xl rounded-3xl bg-forest-800/80 p-6 ring-1 ring-white/10 sm:p-8">
          <div className="text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-primary-400">
              {text('Fikr qoldiring', 'Оставьте отзыв', 'Leave feedback')}
            </p>
            <p className="mt-2 text-sm text-cream/70">
              {text('Tajriba va fikringizni boshqalar bilan ulashing.', 'Поделитесь впечатлениями.', 'Share your experience.')}
            </p>
          </div>
          <form onSubmit={submitFeedback} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-bold uppercase tracking-wide text-cream/70">
                {text('Ismingiz', 'Ваше имя', 'Your name')} *
                <input
                  required
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="mt-1.5 w-full rounded-xl bg-white px-4 py-3 text-sm font-medium text-charcoal outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-primary-400"
                />
              </label>
              <label className="text-xs font-bold uppercase tracking-wide text-cream/70">
                {text('Shahar', 'Город', 'City')}
                <input
                  maxLength={80}
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  className="mt-1.5 w-full rounded-xl bg-white px-4 py-3 text-sm font-medium text-charcoal outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-primary-400"
                />
              </label>
            </div>
            <label className="block text-xs font-bold uppercase tracking-wide text-cream/70">
              {text('Fikringiz', 'Ваш отзыв', 'Your review')} *
              <textarea
                required
                maxLength={500}
                rows={4}
                value={reviewText}
                onChange={(event) => setReviewText(event.target.value)}
                className="mt-1.5 w-full resize-y rounded-xl bg-white px-4 py-3 text-sm font-medium text-charcoal outline-none ring-1 ring-white/10 focus:ring-2 focus:ring-primary-400"
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                className="rounded-full bg-primary-500 px-6 py-3 text-sm font-bold text-white shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-600"
              >
                {text('Fikrni yuborish', 'Отправить отзыв', 'Submit review')}
              </button>
              {formMessage && <p role="status" className="text-sm font-semibold text-emerald-300">{formMessage}</p>}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}

