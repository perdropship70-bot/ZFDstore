import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Home,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatUzPhone, formatUZS, PAYMENT_METHOD_LABELS, pickLoc, UZ_REGIONS } from '@/lib/format';
import { formatBankAccountNumber } from '@/lib/payments';
import { UzMapPicker } from '@/components/ui/UzMapPicker';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { Order, PaymentMethod } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (target: string) => void;
}

function splitSavedStreet(street: string): { mahalla: string; houseNumber: string } {
  const houseMatch = /(\d+)(?:-uy)?\s*$/i.exec(street);
  if (!houseMatch || houseMatch.index === undefined) return { mahalla: street, houseNumber: '' };
  return {
    mahalla: street.slice(0, houseMatch.index).replace(/[,\s]+$/, '').trim(),
    houseNumber: houseMatch[1],
  };
}

export function CartDrawer({ open, onClose, onNavigate }: CartDrawerProps) {
  const { lang, t } = useLang();
  const {
    cart,
    products,
    settings,
    currentUser,
    addresses,
    changeCartQty,
    removeFromCart,
    placeOrder,
    showToast,
  } = useMarketplace();

  const [step, setStep] = useState<'cart' | 'checkout' | 'done'>('cart');
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedMahalla, setSelectedMahalla] = useState('');
  const [locationCoordinates, setLocationCoordinates] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [houseNumberOpen, setHouseNumberOpen] = useState(false);

  const userAddresses = addresses.filter((a) => currentUser && a.userId === currentUser.id);
  const defaultAddr = userAddresses.find((a) => a.isDefault) || userAddresses[0];

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [region, setRegion] = useState('Toshkent shahri');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (open && step === 'checkout') {
      setFullName((v) => v || currentUser?.fullName || defaultAddr?.recipientName || '');
      setPhone((v) => v || currentUser?.phone || defaultAddr?.phone || '');
      setEmail((v) => v || currentUser?.email || '');
      setRegion((v) => (defaultAddr?.region ? defaultAddr.region : v));
      if (defaultAddr) {
        const savedStreet = splitSavedStreet(defaultAddr.street);
        setSelectedMahalla((value) => value || savedStreet.mahalla);
        setHouseNumber((value) => value || savedStreet.houseNumber);
        setHouseNumberOpen((value) => value || Boolean(savedStreet.houseNumber));
      }
    }
  }, [open, step, currentUser, defaultAddr]);

  useEffect(() => {
    if (!open && step === 'done') {
      setStep('cart');
      setPlacedOrder(null);
    }
  }, [open, step]);

  const enriched = cart
    .map((ci) => {
      const product = products.find((p) => p.id === ci.productId);
      if (!product) return null;
      return { product, quantity: ci.quantity };
    })
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const subtotal = enriched.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shipping =
    subtotal === 0 || subtotal >= settings.freeDeliveryThreshold
      ? 0
      : settings.standardDeliveryFee;
  const total = subtotal + shipping;

  const finalizeOrder = () => {
    const fullRegion = selectedDistrict ? `${region}, ${selectedDistrict}` : region;
    const deliveryAddress = [
      selectedMahalla.trim(),
      `Uy ${houseNumber.trim()}`,
      locationCoordinates ? `GPS ${locationCoordinates}` : '',
    ]
      .filter(Boolean)
      .join(', ');
    const res = placeOrder({
      customerName: fullName,
      customerPhone: phone,
      customerEmail: email || 'guest@qurilishbozor.uz',
      region: fullRegion,
      address: deliveryAddress,
      paymentMethod,
      notes,
    });
    if (res.ok && res.order) {
      setPlacedOrder(res.order);
      setStep('done');
      setNotes('');
      showToast(`${t.order_ok_title} (${res.order.orderNumber})`);
    }
  };

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) {
      setFormError(t.auth_err_fields);
      return;
    }
    if (!selectedDistrict || !selectedMahalla.trim() || !houseNumber.trim()) {
      setFormError(
        lang === 'ru'
          ? 'Выберите махаллю на карте и укажите номер дома.'
          : lang === 'en'
            ? 'Select a mahalla on the map and enter the house number.'
            : 'Xaritadan mahallani tanlang va uy raqamini kiriting.'
      );
      return;
    }
    setFormError('');
    if (paymentMethod === 'payme' || paymentMethod === 'click' || paymentMethod === 'uzum') {
      setFormError(t.online_payments_unavailable);
      return;
    }
    finalizeOrder();
  };

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 z-50 bg-charcoal/50 backdrop-blur-sm transition-opacity duration-300 ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />
      <aside
        className={`fixed right-0 top-0 z-50 flex h-full w-full max-w-[100vw] flex-col bg-cream shadow-2xl transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)] sm:max-w-md ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
        aria-label={t.cart_title}
      >
        <div className="flex items-center justify-between border-b border-charcoal/10 px-6 py-5">
          <div className="flex items-center gap-2">
            {step === 'checkout' && (
              <button
                onClick={() => setStep('cart')}
                className="grid h-8 w-8 place-items-center rounded-full bg-white text-ink hover:text-primary-600"
                aria-label={t.back_to_cart}
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-charcoal sm:text-xl">
              {step === 'checkout' ? (
                <>
                  <CreditCard className="h-5 w-5 text-primary-500" />
                  {t.checkout_title}
                </>
              ) : (
                <>
                  <ShoppingCart className="h-5 w-5 text-primary-500" />
                  {t.cart_title}
                  {enriched.length > 0 && (
                    <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-bold text-primary-700">
                      {enriched.reduce((s, i) => s + i.quantity, 0)}
                    </span>
                  )}
                </>
              )}
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label={t.close}
            className="grid h-10 w-10 place-items-center rounded-full transition-colors hover:bg-primary-100 hover:text-primary-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'done' && placedOrder ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="anim-bounce-in grid h-20 w-20 place-items-center rounded-full bg-forest-100 text-forest-600">
              <CheckCircle2 className="h-10 w-10" />
            </span>
            <h3 className="font-display text-2xl font-extrabold text-charcoal">{t.order_ok_title}</h3>
            <p className="rounded-full bg-primary-100 px-4 py-1.5 font-mono text-sm font-bold text-primary-800">
              {t.order_number_label}: {placedOrder.orderNumber}
            </p>
            <p className="text-sm text-ink/70">{t.order_ok_text}</p>
            <div className="mt-2 flex gap-3">
              <button
                onClick={() => {
                  onClose();
                  onNavigate(currentUser ? '#/client' : '#/auth?next=/client');
                }}
                className="rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
              >
                {t.track_order}
              </button>
              <button
                onClick={onClose}
                className="rounded-full bg-white px-5 py-3 text-sm font-semibold text-charcoal ring-1 ring-charcoal/10"
              >
                {t.close}
              </button>
            </div>
          </div>
        ) : enriched.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-8 text-center">
            <span className="grid h-20 w-20 place-items-center rounded-full bg-primary-100 text-primary-500">
              <ShoppingCart className="h-9 w-9" />
            </span>
            <h3 className="font-display text-xl font-bold text-charcoal">{t.cart_empty_title}</h3>
            <p className="text-sm text-ink/60">{t.cart_empty_text}</p>
            <button
              onClick={() => {
                onClose();
                onNavigate('#catalog');
              }}
              className="mt-2 rounded-full bg-primary-500 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-600"
            >
              {t.cart_go_catalog}
            </button>
          </div>
        ) : step === 'checkout' ? (
          <form onSubmit={handleCheckoutSubmit} className="flex flex-1 flex-col overflow-hidden">
            <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
              {userAddresses.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink/60">
                    {t.cl_addresses}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {userAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          setFullName(addr.recipientName);
                          setPhone(addr.phone);
                          setRegion(addr.region);
                          setSelectedDistrict('');
                          setLocationCoordinates('');
                          const savedStreet = splitSavedStreet(addr.street);
                          setSelectedMahalla(
                            [savedStreet.mahalla, addr.landmark].filter(Boolean).join(', ')
                          );
                          setHouseNumber(savedStreet.houseNumber);
                          setHouseNumberOpen(Boolean(savedStreet.houseNumber));
                        }}
                        className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-charcoal ring-1 ring-charcoal/15 hover:ring-primary-400"
                      >
                        {addr.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">{t.full_name} *</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-white px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-ink/60">{t.phone} *</label>
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    maxLength={17}
                    value={phone}
                    onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                    placeholder="+998 90 123 45 67"
                    className="mt-1 w-full rounded-xl bg-white px-4 py-2.5 font-mono text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase tracking-wide text-ink/60">{t.region}</label>
                  <select
                    value={region}
                    onChange={(e) => {
                      setRegion(e.target.value);
                      setSelectedDistrict('');
                      setSelectedMahalla('');
                      setLocationCoordinates('');
                    }}
                    className="mt-1 w-full rounded-xl bg-white px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  >
                    {UZ_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  {lang === 'ru' ? 'Адрес доставки *' : lang === 'en' ? 'Delivery address *' : 'Yetkazib berish manzili *'}
                </label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setMapOpen(true)}
                    className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-charcoal/10 transition-all hover:ring-primary-400 hover:shadow-card"
                  >
                    <MapPin className="h-5 w-5 shrink-0 text-primary-500" />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-charcoal">
                        {lang === 'ru' ? 'Выбрать махаллю' : lang === 'en' ? 'Select mahalla' : 'Mahallani tanlash'}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink/60">
                        {selectedMahalla || selectedDistrict || (lang === 'ru' ? 'Выбрать' : lang === 'en' ? 'Choose' : 'Tanlash')}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-expanded={houseNumberOpen}
                    onClick={() => setHouseNumberOpen(true)}
                    className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left ring-1 ring-charcoal/10 transition-all hover:ring-primary-400 hover:shadow-card"
                  >
                    <Home className="h-5 w-5 shrink-0 text-primary-500" />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold text-charcoal">
                        {lang === 'ru' ? 'Указать номер дома' : lang === 'en' ? 'Enter house number' : 'Uy raqamini yozish'}
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-ink/60">
                        {houseNumber || (lang === 'ru' ? 'Указать' : lang === 'en' ? 'Enter' : 'Kiritish')}
                      </span>
                    </span>
                  </button>
                </div>
                {houseNumberOpen && (
                  <div className="mt-3">
                    <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
                      {lang === 'ru' ? 'Номер дома *' : lang === 'en' ? 'House number *' : 'Uy raqami *'}
                    </label>
                    <input
                      required
                      autoFocus
                      maxLength={20}
                      value={houseNumber}
                      onChange={(event) => setHouseNumber(event.target.value)}
                      placeholder={lang === 'ru' ? 'Например, 14' : lang === 'en' ? 'For example, 14' : 'Masalan, 14'}
                      className="mt-1.5 w-full rounded-xl bg-white px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                    />
                  </div>
                )}
                {(selectedDistrict || selectedMahalla) && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-forest-50 px-2.5 py-1 text-[11px] font-semibold text-forest-800">
                    <MapPin className="h-3 w-3" />
                    {[region, selectedDistrict, selectedMahalla, houseNumber && `Uy ${houseNumber}`]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                )}
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">{t.payment_method}</label>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {(['payme', 'click', 'uzum', 'cash', 'transfer'] as PaymentMethod[]).map((m) => {
                    const isOnline = m === 'payme' || m === 'click' || m === 'uzum';
                    return (
                      <button
                        key={m}
                        type="button"
                        disabled={isOnline}
                        onClick={() => setPaymentMethod(m)}
                        className={`rounded-xl px-3 py-2.5 text-left text-xs font-bold ring-1 transition-all ${
                          isOnline
                            ? 'cursor-not-allowed bg-charcoal/5 text-ink/40 ring-charcoal/5'
                            : paymentMethod === m
                              ? 'bg-primary-500 text-white ring-primary-500 shadow-card'
                              : 'bg-white text-charcoal ring-charcoal/10 hover:ring-primary-300'
                        }`}
                      >
                        {pickLoc(PAYMENT_METHOD_LABELS[m], lang)}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-amber-800">
                  {t.online_payments_unavailable}
                </p>
                {paymentMethod === 'transfer' && (
                  <div className="mt-2.5 space-y-1.5 rounded-2xl bg-forest-50 p-3.5 text-[11px] text-forest-900 ring-1 ring-forest-200">
                    <p className="font-bold">{settings.bankAccount.legalName}</p>
                    <p>{settings.bankAccount.bankName}</p>
                    <p className="font-mono font-bold">
                      H/r: {formatBankAccountNumber(settings.bankAccount.accountNumber)}
                    </p>
                    <p className="font-mono">
                      MFO: {settings.bankAccount.mfo} · STIR: {settings.bankAccount.stir} · OKED: {settings.bankAccount.oked}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const text = `${settings.bankAccount.legalName}\nBank: ${settings.bankAccount.bankName}\nH/r: ${settings.bankAccount.accountNumber}\nMFO: ${settings.bankAccount.mfo}\nSTIR: ${settings.bankAccount.stir}\nOKED: ${settings.bankAccount.oked}`;
                        navigator.clipboard?.writeText(text).catch(() => {});
                        showToast('Rekvizitlar nusxalandi');
                      }}
                      className="mt-1 rounded-full bg-forest-600 px-3 py-1 text-[10px] font-bold text-white hover:bg-forest-700"
                    >
                      Rekvizitlarni nusxalash
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">{t.order_note}</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl bg-white px-4 py-2 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                />
              </div>
              {formError && <p className="text-xs font-semibold text-red-600">{formError}</p>}
            </div>

            <div className="border-t border-charcoal/10 bg-white px-6 py-5">
              <div className="flex justify-between font-display text-lg font-extrabold text-charcoal">
                <span>{t.total_label}</span>
                <span>{formatUZS(total, lang)}</span>
              </div>
              <button
                type="submit"
                className="mt-4 w-full rounded-full bg-primary-500 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-600"
              >
                {t.place_order}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              {enriched.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="anim-fade-up mb-3 flex gap-3.5 rounded-2xl bg-white p-3 shadow-card ring-1 ring-charcoal/5"
                >
                  <SmartImage
                    src={product.images[0]}
                    alt={pickLoc(product.name, lang)}
                    className="h-20 w-20 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-charcoal">
                      {pickLoc(product.name, lang)}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-primary-600">
                      {formatUZS(product.price, lang)}{' '}
                      <span className="text-xs font-normal text-ink/50">
                        / {pickLoc(product.unit, lang)}
                      </span>
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <div className="flex items-center rounded-full bg-cream ring-1 ring-charcoal/10">
                        <button
                          onClick={() => changeCartQty(product.id, -1)}
                          className="grid h-8 w-8 place-items-center rounded-l-full text-ink hover:text-primary-600"
                          aria-label={t.decrease}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                        <button
                          onClick={() => changeCartQty(product.id, 1)}
                          className="grid h-8 w-8 place-items-center rounded-r-full text-ink hover:text-primary-600"
                          aria-label={t.increase}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeFromCart(product.id)}
                        aria-label={t.remove}
                        className="grid h-8 w-8 place-items-center rounded-full text-ink/40 transition-colors hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-charcoal/10 bg-white px-6 py-5">
              <dl className="space-y-1.5 text-sm">
                <div className="flex justify-between text-ink/70">
                  <dt>{t.items_label}</dt>
                  <dd>{formatUZS(subtotal, lang)}</dd>
                </div>
                <div className="flex justify-between text-ink/70">
                  <dt className="flex items-center gap-1.5">
                    <Truck className="h-4 w-4" />
                    {t.delivery_label}
                  </dt>
                  <dd>{shipping === 0 ? t.free_label : formatUZS(shipping, lang)}</dd>
                </div>
                <div className="flex justify-between border-t border-charcoal/10 pt-2 font-display text-lg font-extrabold text-charcoal">
                  <dt>{t.total_label}</dt>
                  <dd>{formatUZS(total, lang)}</dd>
                </div>
              </dl>

              <button
                onClick={() => setStep('checkout')}
                className="mt-4 w-full rounded-full bg-primary-500 py-3.5 font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-primary-600"
              >
                {t.checkout_btn}
              </button>
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-ink/50">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.secure_note}
              </p>
            </div>
          </>
        )}
      </aside>

      <UzMapPicker
        open={mapOpen}
        initialRegion={region}
        initialDistrict={selectedDistrict}
        initialMahalla={selectedMahalla}
        onClose={() => setMapOpen(false)}
        onConfirm={({ region: r, district, mahalla, lat, lon }) => {
          setRegion(r);
          setSelectedDistrict(district);
          setSelectedMahalla(mahalla);
          setLocationCoordinates(`${lat.toFixed(5)}, ${lon.toFixed(5)}`);
          setMapOpen(false);
          showToast(`${r}, ${district}, ${mahalla}`);
        }}
      />
    </>
  );
}
