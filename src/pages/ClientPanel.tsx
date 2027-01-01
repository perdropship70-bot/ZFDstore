import {
  CheckCircle2,
  Heart,
  MapPin,
  Package,
  Plus,
  ShoppingCart,
  Trash2,
  Truck,
  User,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import {
  formatDateTime,
  formatUzPhone,
  formatUZS,
  ORDER_STATUS_STYLES,
  PAYMENT_METHOD_LABELS,
  pickLoc,
  UZ_REGIONS,
} from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { OrderStatus } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';
import { OrderItemsPreview } from '@/components/OrderItemsPreview';

type ClientTab = 'orders' | 'favorites' | 'addresses' | 'profile';

const TRACK_STEPS: OrderStatus[] = ['new', 'confirmed', 'processing', 'shipped', 'delivered'];

export function ClientPanel({
  onOpenCart,
  onOpenProduct,
}: {
  onOpenCart: () => void;
  onOpenProduct: (id: string) => void;
}) {
  const { lang, t, setLang } = useLang();
  const {
    currentUser,
    orders,
    products,
    favorites,
    addresses,
    cartCount,
    toggleFavorite,
    addToCart,
    cancelOwnOrder,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    updateProfile,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<ClientTab>('orders');
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  // Profile form
  const [pName, setPName] = useState(currentUser?.fullName || '');
  const [pPhone, setPPhone] = useState(currentUser?.phone || '');

  // Address form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [aLabel, setALabel] = useState('');
  const [aRecipient, setARecipient] = useState(currentUser?.fullName || '');
  const [aPhone, setAPhone] = useState(currentUser?.phone || '');
  const [aRegion, setARegion] = useState('Toshkent shahri');
  const [aStreet, setAStreet] = useState('');
  const [aLandmark, setALandmark] = useState('');

  if (!currentUser) return null;

  const myOrders = orders.filter((o) => o.userId === currentUser.id);
  const myFavProducts = products.filter((p) => favorites.includes(p.id));
  const myAddresses = addresses.filter((a) => a.userId === currentUser.id);
  const totalSpent = myOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + o.total, 0);

  const statusLabel = (s: OrderStatus) => {
    const map: Record<OrderStatus, string> = {
      new: t.status_new,
      confirmed: t.status_confirmed,
      processing: t.status_processing,
      shipped: t.status_shipped,
      delivered: t.status_delivered,
      cancelled: t.status_cancelled,
    };
    return map[s];
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ fullName: pName.trim() || currentUser.fullName, phone: pPhone.trim(), language: lang });
    showToast(t.saved_ok);
  };

  const handleAddAddr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!aLabel.trim() || !aStreet.trim()) return;
    addAddress({
      label: aLabel.trim(),
      recipientName: aRecipient.trim() || currentUser.fullName,
      phone: aPhone.trim() || currentUser.phone,
      region: aRegion,
      street: aStreet.trim(),
      landmark: aLandmark.trim(),
      isDefault: myAddresses.length === 0,
    });
    setALabel('');
    setAStreet('');
    setALandmark('');
    setShowAddrForm(false);
    showToast(t.saved_ok);
  };

  const tabs: { key: ClientTab; label: string; icon: typeof Package; count?: number }[] = [
    { key: 'orders', label: t.cl_orders, icon: Package, count: myOrders.length },
    { key: 'favorites', label: t.cl_favorites, icon: Heart, count: myFavProducts.length },
    { key: 'addresses', label: t.cl_addresses, icon: MapPin, count: myAddresses.length },
    { key: 'profile', label: t.cl_profile, icon: User },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      {/* Header banner */}
      <div className="rounded-3xl bg-charcoal p-6 text-cream shadow-card sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-primary-500 font-display text-2xl font-extrabold text-white">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-primary-400">
                {t.panel_client}
              </p>
              <h1 className="font-display text-2xl font-extrabold sm:text-3xl">
                {t.cl_welcome}, {currentUser.fullName.split(' ')[0]}!
              </h1>
              <p className="text-xs text-cream/60">{currentUser.email}</p>
            </div>
          </div>
          <button
            onClick={onOpenCart}
            className="flex items-center justify-center gap-2 rounded-full bg-primary-500 px-5 py-3 text-sm font-bold text-white transition-all hover:bg-primary-600"
          >
            <ShoppingCart className="h-4 w-4" />
            {t.cl_cart} ({cartCount})
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">{t.cl_total_orders}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{myOrders.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">{t.cl_total_spent}</p>
            <p className="font-display mt-1 text-xl font-extrabold sm:text-2xl">
              {formatUZS(totalSpent, lang)}
            </p>
          </div>
          <div className="col-span-2 rounded-2xl bg-white/10 p-4 backdrop-blur sm:col-span-1">
            <p className="text-xs text-cream/60">{t.cl_saved_items}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{myFavProducts.length}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="rail mt-6 flex gap-2 overflow-x-auto pb-2">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                active
                  ? 'bg-primary-500 text-white shadow-card'
                  : 'bg-white text-ink ring-1 ring-charcoal/10 hover:text-primary-600'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tb.label}
              {tb.count !== undefined && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-white/25 text-white' : 'bg-cream text-ink/70'
                  }`}
                >
                  {tb.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ORDERS TAB */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          {myOrders.length === 0 ? (
            <div className="rounded-3xl bg-white p-12 text-center shadow-card ring-1 ring-charcoal/5">
              <Package className="mx-auto h-12 w-12 text-primary-300" />
              <p className="mt-3 font-display text-lg font-bold text-charcoal">{t.cl_no_orders}</p>
            </div>
          ) : (
            myOrders.map((order) => {
              const stepIdx = TRACK_STEPS.indexOf(order.status);
              const isOpen = expandedOrder === order.id;
              return (
                <div
                  key={order.id}
                  className="overflow-hidden rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-sm font-bold text-charcoal">
                          {order.orderNumber}
                        </span>
                        <span
                          className={`rounded-full px-3 py-0.5 text-xs font-bold ring-1 ${ORDER_STATUS_STYLES[order.status]}`}
                        >
                          {statusLabel(order.status)}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-ink/60">
                        {formatDateTime(order.createdAt, lang)} ·{' '}
                        {pickLoc(PAYMENT_METHOD_LABELS[order.paymentMethod], lang)} · {order.region}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-display text-lg font-extrabold text-charcoal">
                        {formatUZS(order.total, lang)}
                      </p>
                      <button
                        onClick={() => setExpandedOrder(isOpen ? null : order.id)}
                        className="text-xs font-bold text-primary-600 hover:underline"
                      >
                        {t.cl_tracking} {isOpen ? '▲' : '▼'}
                      </button>
                    </div>
                  </div>

                  {/* Items preview */}
                  <div className="mt-4"><OrderItemsPreview items={order.items} /></div>

                  {/* Tracking timeline */}
                  {(isOpen || order.status !== 'delivered') && order.status !== 'cancelled' && (
                    <div className="mt-5 rounded-2xl bg-cream/80 p-4">
                      <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink/60">
                        <Truck className="h-4 w-4 text-primary-500" />
                        {t.cl_tracking}
                      </p>
                      <div className="grid grid-cols-5 gap-2">
                        {TRACK_STEPS.map((st, idx) => {
                          const done = idx <= stepIdx;
                          return (
                            <div key={st} className="flex flex-col items-center text-center">
                              <span
                                className={`grid h-7 w-7 place-items-center rounded-full text-xs font-bold ${
                                  done
                                    ? 'bg-forest-500 text-white'
                                    : 'bg-white text-ink/30 ring-1 ring-charcoal/10'
                                }`}
                              >
                                {done ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                              </span>
                              <span
                                className={`mt-1.5 text-[10px] font-semibold leading-tight sm:text-xs ${
                                  done ? 'text-charcoal' : 'text-ink/40'
                                }`}
                              >
                                {statusLabel(st)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                      {isOpen && order.trackingEvents.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t border-charcoal/10 pt-3 text-xs">
                          {order.trackingEvents.map((ev, i) => (
                            <li key={i} className="flex justify-between gap-2">
                              <span className="font-medium text-charcoal">
                                {pickLoc(ev.note, lang)}
                              </span>
                              <span className="shrink-0 text-ink/50">
                                {formatDateTime(ev.timestamp, lang)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {order.status === 'new' && (
                    <div className="mt-4 flex justify-end">
                      <button
                        onClick={() => {
                          if (cancelOwnOrder(order.id)) showToast(t.status_cancelled);
                        }}
                        className="flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-1.5 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t.cl_cancel_order}
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* FAVORITES TAB */}
      {tab === 'favorites' && (
        <div className="mt-6">
          {myFavProducts.length === 0 ? (
            <div className="rounded-3xl bg-white p-12 text-center shadow-card ring-1 ring-charcoal/5">
              <Heart className="mx-auto h-12 w-12 text-primary-300" />
              <p className="mt-3 font-display text-lg font-bold text-charcoal">
                {t.cl_no_favorites}
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myFavProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-charcoal/5"
                >
                  <button onClick={() => onOpenProduct(p.id)} className="aspect-[16/10] overflow-hidden">
                    <SmartImage
                      src={p.images[0]}
                      alt={pickLoc(p.name, lang)}
                      className="h-full w-full object-cover transition-transform hover:scale-105"
                    />
                  </button>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="font-display line-clamp-1 font-bold text-charcoal">
                      {pickLoc(p.name, lang)}
                    </h3>
                    <p className="mt-1 font-display text-lg font-extrabold text-primary-600">
                      {formatUZS(p.price, lang)}
                    </p>
                    <div className="mt-auto flex gap-2 pt-4">
                      <button
                        onClick={() => {
                          addToCart(p.id, 1);
                          showToast(`${pickLoc(p.name, lang)} ${t.added_to_cart}`);
                        }}
                        className="flex-1 rounded-full bg-primary-500 py-2 text-xs font-bold text-white hover:bg-primary-600"
                      >
                        {t.cl_move_to_cart}
                      </button>
                      <button
                        onClick={() => toggleFavorite(p.id)}
                        className="grid h-9 w-9 place-items-center rounded-full bg-red-50 text-red-500 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ADDRESSES TAB */}
      {tab === 'addresses' && (
        <div className="mt-6 space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAddrForm((v) => !v)}
              className="flex items-center gap-2 rounded-full bg-primary-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-600"
            >
              <Plus className="h-4 w-4" />
              {t.cl_add_address}
            </button>
          </div>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddr}
              className="anim-fade-up grid gap-3 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:grid-cols-2"
            >
              <input
                required
                placeholder="Label (e.g., Chilonzor obyekt)"
                value={aLabel}
                onChange={(e) => setALabel(e.target.value)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <input
                required
                placeholder={t.full_name}
                value={aRecipient}
                onChange={(e) => setARecipient(e.target.value)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={17}
                placeholder="+998 90 123 45 67"
                value={aPhone}
                onChange={(e) => setAPhone(formatUzPhone(e.target.value))}
                className="rounded-xl bg-cream px-4 py-2.5 font-mono text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <select
                value={aRegion}
                onChange={(e) => setARegion(e.target.value)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              >
                {UZ_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <input
                required
                placeholder={t.address}
                value={aStreet}
                onChange={(e) => setAStreet(e.target.value)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400 sm:col-span-2"
              />
              <input
                placeholder="Landmark"
                value={aLandmark}
                onChange={(e) => setALandmark(e.target.value)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400 sm:col-span-2"
              />
              <div className="flex justify-end gap-2 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="rounded-full bg-cream px-5 py-2 text-sm font-semibold text-charcoal"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-primary-500 px-6 py-2 text-sm font-bold text-white"
                >
                  {t.save}
                </button>
              </div>
            </form>
          )}

          {myAddresses.length === 0 ? (
            <div className="rounded-3xl bg-white p-12 text-center shadow-card ring-1 ring-charcoal/5">
              <MapPin className="mx-auto h-12 w-12 text-primary-300" />
              <p className="mt-3 font-display text-lg font-bold text-charcoal">
                {t.cl_no_addresses}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {myAddresses.map((addr) => (
                <div
                  key={addr.id}
                  className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-display font-bold text-charcoal">{addr.label}</span>
                      {addr.isDefault && (
                        <span className="ml-2 rounded-full bg-forest-100 px-2.5 py-0.5 text-[10px] font-bold text-forest-700">
                          {t.cl_default}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => deleteAddress(addr.id)}
                      className="rounded-full p-1.5 text-ink/40 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-ink/80">
                    {addr.region}, {addr.street}
                  </p>
                  {addr.landmark && <p className="text-xs text-ink/50">{addr.landmark}</p>}
                  <p className="mt-2 text-xs font-semibold text-ink/70">
                    {addr.recipientName} · {addr.phone}
                  </p>
                  {!addr.isDefault && (
                    <button
                      onClick={() => setDefaultAddress(addr.id)}
                      className="mt-3 text-xs font-bold text-primary-600 hover:underline"
                    >
                      Set default
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PROFILE TAB */}
      {tab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 max-w-xl space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:p-8"
        >
          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.full_name}
            </label>
            <input
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.email}
            </label>
            <input
              value={currentUser.email}
              disabled
              className="mt-1 w-full rounded-xl bg-charcoal/5 px-4 py-3 text-sm text-ink/60"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.phone}
            </label>
            <input
              type="tel"
              inputMode="numeric"
              maxLength={17}
              value={pPhone}
              onChange={(e) => setPPhone(formatUzPhone(e.target.value))}
              placeholder="+998 90 123 45 67"
              className="mt-1 w-full rounded-xl bg-cream px-4 py-3 font-mono text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
            />
          </div>
          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.cl_language}
            </label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as 'uz' | 'ru' | 'en')}
              className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
            >
              <option value="uz">O‘zbekcha</option>
              <option value="ru">Русский</option>
              <option value="en">English</option>
            </select>
          </div>
          <button
            type="submit"
            className="rounded-full bg-primary-500 px-7 py-3 text-sm font-bold text-white hover:bg-primary-600"
          >
            {t.save}
          </button>
        </form>
      )}
    </div>
  );
}
