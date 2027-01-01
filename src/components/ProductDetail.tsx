import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { formatUZS, pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Product } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

const PRODUCT_REVIEWS_STORAGE_KEY = 'qb_product_reviews_v1';
const GUEST_REVIEWER_STORAGE_KEY = 'qb_guest_reviewer_id_v1';

interface ProductReview {
  id: string;
  productId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
  starVotes: string[];
}

function isProductReview(value: unknown): value is ProductReview {
  if (!value || typeof value !== 'object') return false;
  return (
    'id' in value &&
    typeof value.id === 'string' &&
    'productId' in value &&
    typeof value.productId === 'string' &&
    'authorId' in value &&
    typeof value.authorId === 'string' &&
    'authorName' in value &&
    typeof value.authorName === 'string' &&
    'text' in value &&
    typeof value.text === 'string' &&
    'createdAt' in value &&
    typeof value.createdAt === 'string' &&
    'starVotes' in value &&
    Array.isArray(value.starVotes) &&
    value.starVotes.every((reviewerId) => typeof reviewerId === 'string')
  );
}

function getReviewerId(userId: string | undefined): string {
  if (userId) return `user:${userId}`;
  try {
    const savedId = window.localStorage.getItem(GUEST_REVIEWER_STORAGE_KEY);
    if (savedId) return `guest:${savedId}`;
    const newId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    window.localStorage.setItem(GUEST_REVIEWER_STORAGE_KEY, newId);
    return `guest:${newId}`;
  } catch (error) {
    console.error('Unable to persist guest review identity.', error);
    return `guest:temporary-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

interface ProductDetailProps {
  product: Product;
  onBack: () => void;
  onAdd: (p: Product, el: HTMLElement | null, qty?: number) => void;
  onOpen: (p: Product) => void;
}

export function ProductDetail({ product, onBack, onAdd, onOpen }: ProductDetailProps) {
  const { lang, t } = useLang();
  const { products, sellers, favorites, toggleFavorite, showToast, incrementProductViews, currentUser } = useMarketplace();
  const [imgIdx, setImgIdx] = useState(0);
  const [variantIdx, setVariantIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [allProductReviews, setAllProductReviews] = useState<ProductReview[]>([]);
  const [reviewerId, setReviewerId] = useState('');
  const [reviewName, setReviewName] = useState('');
  const [reviewText, setReviewText] = useState('');
  const [reviewMessage, setReviewMessage] = useState('');
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const copy = (uz: string, ru: string, en: string) => (lang === 'ru' ? ru : lang === 'en' ? en : uz);

  useEffect(() => {
    setImgIdx(0);
    setVariantIdx(0);
    setQty(1);
    setReviewText('');
    setReviewMessage('');
    setReviewsOpen(false);
    incrementProductViews(product.id);
    window.scrollTo({ top: 0 });
  }, [product.id, incrementProductViews]);

  useEffect(() => {
    setReviewerId(getReviewerId(currentUser?.id));
    setReviewName(currentUser?.fullName ?? '');
  }, [product.id, currentUser?.id, currentUser?.fullName]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PRODUCT_REVIEWS_STORAGE_KEY);
      if (!raw) {
        setAllProductReviews([]);
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        console.error('Saved product reviews have an invalid format.');
        setAllProductReviews([]);
        return;
      }
      const validReviews = parsed.filter(isProductReview);
      if (validReviews.length !== parsed.length) {
        console.error('Some saved product reviews were invalid and have been ignored.');
      }
      setAllProductReviews(validReviews);
    } catch (error) {
      console.error('Unable to load saved product reviews.', error);
      setAllProductReviews([]);
    }
  }, []);

  const productReviews = allProductReviews
    .filter((review) => review.productId === product.id)
    .sort((a, b) => b.starVotes.length - a.starVotes.length || b.createdAt.localeCompare(a.createdAt));
  const isOwnReview = (review: ProductReview) =>
    review.authorId === reviewerId ||
    Boolean(
      currentUser?.fullName.trim() &&
        currentUser.fullName.trim().toLocaleLowerCase() === review.authorName.trim().toLocaleLowerCase()
    );

  const persistProductReviews = (reviews: ProductReview[]) => {
    setAllProductReviews(reviews);
    try {
      window.localStorage.setItem(PRODUCT_REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
      return true;
    } catch (error) {
      console.error('Unable to save product reviews.', error);
      return false;
    }
  };

  const submitProductReview = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = reviewName.trim();
    const trimmedText = reviewText.trim();
    if (!reviewerId || !trimmedName || !trimmedText) return;

    const review: ProductReview = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      productId: product.id,
      authorId: reviewerId,
      authorName: trimmedName,
      text: trimmedText,
      createdAt: new Date().toISOString(),
      starVotes: [],
    };
    const saved = persistProductReviews([review, ...allProductReviews]);
    setReviewText('');
    setReviewMessage(
      saved
        ? copy('Fikringiz saqlandi.', 'Ваш отзыв сохранен.', 'Your review has been saved.')
        : copy('Fikringiz qo‘shildi, ammo saqlanmadi.', 'Отзыв добавлен, но не сохранен.', 'Your review was added but could not be saved.')
    );
  };

  const addStarToReview = (review: ProductReview) => {
    if (!reviewerId || isOwnReview(review) || review.starVotes.includes(reviewerId)) return;
    const updated = allProductReviews.map((item) =>
      item.id === review.id ? { ...item, starVotes: [...item.starVotes, reviewerId] } : item
    );
    if (!persistProductReviews(updated)) {
      showToast(copy('Yulduz qurilmada saqlanmadi.', 'Звезда не сохранена на устройстве.', 'The star could not be saved on this device.'));
    }
  };

  const seller = sellers.find((s) => s.id === product.sellerId);
  const liked = favorites.includes(product.id);
  const name = pickLoc(product.name, lang);
  const unit = pickLoc(product.unit, lang);
  const related = products
    .filter((p) => p.id !== product.id && p.isActive && p.category === product.category)
    .slice(0, 3);
  const fallbackRelated =
    related.length > 0
      ? related
      : products.filter((p) => p.id !== product.id && p.isActive).slice(0, 3);

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
      <button
        onClick={onBack}
        className="group flex items-center gap-2 text-sm font-semibold text-ink/70 transition-colors hover:text-primary-600"
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-white shadow-card transition-transform group-hover:-translate-x-1">
          <ArrowLeft className="h-4 w-4" />
        </span>
        {t.back_to_catalog}
      </button>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        {/* gallery */}
        <div ref={galleryRef} className="anim-fade-up">
          <div className="relative overflow-hidden rounded-3xl bg-white shadow-card">
            <SmartImage
              key={imgIdx}
              src={product.images[imgIdx] || product.images[0]}
              alt={name}
              className="anim-fade-up aspect-[4/3] w-full object-cover"
            />
            {product.badge && (
              <span className="absolute left-4 top-4 rounded-full bg-charcoal/90 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-cream">
                {pickLoc(product.badge, lang)}
              </span>
            )}
            {discount > 0 && (
              <span className="absolute right-4 top-4 rounded-full bg-primary-500 px-4 py-1.5 text-xs font-bold text-white">
                -{discount}% {t.off}
              </span>
            )}

            <div className="mt-8 rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5 sm:p-6">
              <h2 className="font-display text-xl font-extrabold text-charcoal">
                {copy('Fikr qoldiring', 'Оставьте отзыв', 'Leave a review')}
              </h2>
              <p className="mt-1 text-sm text-ink/60">
                {copy('Ushbu mahsulot haqida fikringizni yozing.', 'Поделитесь мнением об этом товаре.', 'Share your thoughts about this product.')}
              </p>
              <form onSubmit={submitProductReview} className="mt-4 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/60">
                  {copy('Ismingiz', 'Ваше имя', 'Your name')}
                  <input
                    required
                    maxLength={80}
                    value={reviewName}
                    onChange={(event) => setReviewName(event.target.value)}
                    className="mt-1.5 w-full rounded-xl bg-cream px-4 py-2.5 text-sm font-medium text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <label className="block text-xs font-bold uppercase tracking-wide text-ink/60">
                  {copy('Fikringiz', 'Ваш отзыв', 'Your review')}
                  <textarea
                    required
                    maxLength={500}
                    rows={4}
                    value={reviewText}
                    onChange={(event) => setReviewText(event.target.value)}
                    className="mt-1.5 w-full resize-y rounded-xl bg-cream px-4 py-3 text-sm font-medium text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </label>
                <button
                  type="submit"
                  className="rounded-full bg-primary-500 px-5 py-2.5 text-sm font-bold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-600"
                >
                  {copy('Fikrni yuborish', 'Отправить отзыв', 'Submit review')}
                </button>
                {reviewMessage && <p role="status" className="text-sm font-semibold text-forest-700">{reviewMessage}</p>}
              </form>
              <button
                type="button"
                onClick={() => setReviewsOpen(true)}
                className="mt-4 w-full rounded-full bg-cream px-5 py-3 text-sm font-bold text-charcoal ring-1 ring-charcoal/10 transition-all hover:bg-primary-50 hover:text-primary-700"
              >
                {copy('Fikrlarni ko‘rish', 'Посмотреть отзывы', 'View reviews')} ({productReviews.length})
              </button>
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {product.images.map((src, i) => (
                <button
                  key={`${src}-${i}`}
                  onClick={() => setImgIdx(i)}
                  className={`overflow-hidden rounded-2xl ring-2 transition-all ${
                    i === imgIdx ? 'ring-primary-500' : 'ring-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <SmartImage src={src} alt={name} className="h-20 w-24 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* info */}
        <div className="anim-fade-up" style={{ animationDelay: '100ms' }}>
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="flex text-primary-500">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`h-4 w-4 ${i < Math.round(product.rating) ? 'fill-current' : 'text-charcoal/20'}`}
                />
              ))}
            </span>
            <b className="text-charcoal">{product.rating.toFixed(1)}</b>
            <span className="text-ink/60">· {product.reviews} {t.reviews_count}</span>
            <span className="rounded-full bg-primary-50 px-2.5 py-0.5 text-xs font-semibold text-primary-700">
              {t.sku_label}: {product.sku}
            </span>
          </div>

          <h1 className="font-display mt-3 text-3xl font-extrabold tracking-tight text-charcoal sm:text-4xl">
            {name}
          </h1>
          <p className="mt-2 text-lg text-primary-700">{pickLoc(product.tagline, lang)}</p>

          <div className="mt-6 flex flex-wrap items-baseline gap-3">
            <p className="font-display text-3xl font-extrabold text-charcoal sm:text-4xl">
              {formatUZS(product.price, lang)}
            </p>
            <span className="text-base font-semibold text-ink/50">/ {unit}</span>
            {product.oldPrice && (
              <p className="text-lg text-ink/40 line-through">{formatUZS(product.oldPrice, lang)}</p>
            )}
          </div>

          <p className="mt-5 leading-relaxed text-ink/80">{pickLoc(product.description, lang)}</p>

          {/* variants */}
          {product.variants.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold text-charcoal">{t.color}</p>
              <div className="mt-2.5 flex gap-3">
                {product.variants.map((c, i) => (
                  <button
                    key={c}
                    onClick={() => setVariantIdx(i)}
                    aria-label={`Variant ${i + 1}`}
                    className={`grid h-10 w-10 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-cream transition-all ${
                      i === variantIdx ? 'ring-primary-500' : 'ring-charcoal/15 hover:ring-charcoal/40'
                    }`}
                    style={{ backgroundColor: c }}
                  >
                    {i === variantIdx && (
                      <Check
                        className={`h-4 w-4 ${
                          ['#1F1B16', '#1F2937', '#374151', '#7C2D12', '#14532D', '#1E3A8A', '#0F766E', '#2563EB', '#4B5563', '#9A3412', '#B45309'].includes(c)
                            ? 'text-white'
                            : 'text-charcoal'
                        }`}
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* qty + add + fav */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full bg-white shadow-card ring-1 ring-charcoal/10">
              <button
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="grid h-12 w-12 place-items-center rounded-l-full text-ink transition-colors hover:bg-primary-50"
                aria-label={t.decrease}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span key={qty} className="anim-bounce-in w-12 text-center font-display text-lg font-bold">
                {qty}
              </span>
              <button
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
                className="grid h-12 w-12 place-items-center rounded-r-full text-ink transition-colors hover:bg-primary-50"
                aria-label={t.increase}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              onClick={() => onAdd(product, galleryRef.current, qty)}
              disabled={product.stock <= 0}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary-500 px-8 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-600 disabled:opacity-50 sm:flex-none"
            >
              <ShoppingBag className="h-5 w-5" />
              {product.stock <= 0 ? t.out_of_stock : t.add_to_cart}
            </button>

            <button
              onClick={() => {
                const added = toggleFavorite(product.id);
                showToast(added ? t.added_fav : t.removed_fav);
              }}
              aria-label={t.favorites}
              className={`grid h-12 w-12 place-items-center rounded-full shadow-card ring-1 transition-all ${
                liked
                  ? 'bg-primary-500 text-white ring-primary-500'
                  : 'bg-white text-ink ring-charcoal/10 hover:text-primary-600'
              }`}
            >
              <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
            </button>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink/70">
            <span className="flex items-center gap-2">
              <Truck className="h-4 w-4 text-forest-500" />
              {product.stock > 0
                ? `${product.stock.toLocaleString('ru-RU')} ${unit} ${t.in_stock}`
                : t.out_of_stock}
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-forest-500" />
              {t.warranty_note}
            </span>
          </div>

          {/* Seller card */}
          {seller && (
            <div className="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-charcoal/5">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary-100 text-primary-600">
                  <Store className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-medium text-ink/50">{t.seller_label}</p>
                  <p className="flex items-center gap-1.5 text-sm font-bold text-charcoal">
                    {seller.name}
                    {seller.verified && <BadgeCheck className="h-4 w-4 text-forest-600" />}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-forest-50 px-3 py-1 text-xs font-bold text-forest-700">
                ★ {seller.rating.toFixed(1)} · {seller.city}
              </span>
            </div>
          )}

          {/* Tech specs */}
          {Object.keys(product.specs).length > 0 && (
            <div className="mt-6 rounded-2xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-charcoal">
                {t.specs_title}
              </h2>
              <dl className="mt-3 divide-y divide-charcoal/10 text-sm">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 py-2.5">
                    <dt className="text-ink/60">{k}</dt>
                    <dd className="font-semibold text-charcoal">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>

      {reviewsOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-charcoal/70 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => setReviewsOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-reviews-title"
            className="anim-modal-in flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-cream shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-charcoal/10 px-5 py-4 sm:px-6">
              <div>
                <h2 id="product-reviews-title" className="font-display text-lg font-extrabold text-charcoal">
                  {copy('Mahsulot fikrlari', 'Отзывы о товаре', 'Product reviews')}
                </h2>
                <p className="mt-0.5 text-sm text-ink/60">{name}</p>
              </div>
              <button
                type="button"
                aria-label={copy('Yopish', 'Закрыть', 'Close')}
                onClick={() => setReviewsOpen(false)}
                className="rounded-full bg-white p-2 text-ink/60 hover:text-charcoal"
              >
                <span aria-hidden="true" className="text-xl leading-none">×</span>
              </button>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5 sm:p-6">
              {productReviews.length === 0 ? (
                <p className="rounded-2xl bg-white p-5 text-center text-sm text-ink/60">
                  {copy('Hozircha fikrlar yo‘q. Birinchi bo‘lib fikr qoldiring.', 'Пока отзывов нет. Оставьте первый отзыв.', 'No reviews yet. Be the first to leave one.')}
                </p>
              ) : (
                productReviews.map((review) => {
                  const ownReview = isOwnReview(review);
                  const hasStarred = review.starVotes.includes(reviewerId);
                  return (
                    <article key={review.id} className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-charcoal/5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-charcoal">{review.authorName}</p>
                          <time className="text-xs text-ink/50" dateTime={review.createdAt}>
                            {new Date(review.createdAt).toLocaleDateString(lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ')}
                          </time>
                        </div>
                        <button
                          type="button"
                          disabled={ownReview || hasStarred || !reviewerId}
                          aria-label={copy('Fikrga yulduz berish', 'Поставить звезду отзыву', 'Star this review')}
                          title={
                            ownReview
                              ? copy('O‘z fikringizga yulduz bera olmaysiz', 'Нельзя поставить звезду своему отзыву', 'You cannot star your own review')
                              : hasStarred
                                ? copy('Yulduz berildi', 'Звезда поставлена', 'Star given')
                                : copy('Fikrga yulduz bering', 'Поставить звезду', 'Give this review a star')
                          }
                          onClick={() => addStarToReview(review)}
                          className="inline-flex items-center gap-1.5 rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-primary-700 transition-colors hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Star className={`h-4 w-4 ${hasStarred ? 'fill-primary-500 text-primary-500' : ''}`} />
                          {review.starVotes.length}
                        </button>
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">{review.text}</p>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* related */}
      <div className="mt-20">
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-charcoal">
          {t.related}
        </h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {fallbackRelated.map((p, i) => (
            <button
              key={p.id}
              onClick={() => onOpen(p)}
              className="anim-fade-up group flex items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-card ring-1 ring-charcoal/5 transition-all hover:-translate-y-1 hover:shadow-card-hover"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <SmartImage
                src={p.images[0]}
                alt={pickLoc(p.name, lang)}
                className="h-20 w-20 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0">
                <p className="font-display truncate text-sm font-bold text-charcoal group-hover:text-primary-600">
                  {pickLoc(p.name, lang)}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-ink/60">{pickLoc(p.tagline, lang)}</p>
                <p className="font-display mt-1.5 text-sm font-extrabold text-charcoal">
                  {formatUZS(p.price, lang)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
