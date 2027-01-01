import {
  BadgeCheck,
  Camera,
  CreditCard,
  MapPin,
  Package,
  Plus,
  ShoppingBag,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { useState } from 'react';
import { CameraCaptureModal } from '@/components/ui/CameraCaptureModal';
import { SmartImage } from '@/components/ui/SmartImage';
import { formatDateTime, formatUZS, ORDER_STATUS_STYLES, pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { OrderStatus } from '@/types/marketplace';

type SellerTab = 'overview' | 'products' | 'orders' | 'payouts' | 'profile';

export function SellerPanel() {
  const { lang, t } = useLang();
  const {
    currentUser,
    sellers,
    products,
    orders,
    payments,
    categories,
    addProduct,
    updateProduct,
    updateSeller,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<SellerTab>('overview');
  const [cameraOpen, setCameraOpen] = useState(false);

  // Match seller by email/id or default to first seller for demo visibility
  const seller =
    sellers.find((s) => currentUser && s.email.toLowerCase() === currentUser.email.toLowerCase()) ||
    sellers[0];

  const [name, setName] = useState(seller?.name || '');
  const [city, setCity] = useState(seller?.city || 'Toshkent');
  const [phone, setPhone] = useState(seller?.phone || '');

  // Quick product creation state
  const [showAdd, setShowAdd] = useState(false);
  const [pName, setPName] = useState('');
  const [pCat, setPCat] = useState(categories[0]?.slug || 'cement');
  const [pPrice, setPPrice] = useState('100000');
  const [pStock, setPStock] = useState('50');
  const [pUnit, setPUnit] = useState('dona');
  const [pImg, setPImg] = useState('/images/cement.jpg');

  if (!seller) {
    return (
      <div className="mx-auto max-w-3xl px-4 pb-20 pt-32 text-center">
        <Store className="mx-auto h-12 w-12 text-primary-400" />
        <h1 className="font-display mt-3 text-2xl font-bold text-charcoal">{t.panel_seller}</h1>
        <p className="mt-2 text-sm text-ink/60">No seller store is linked to this account yet.</p>
      </div>
    );
  }

  const myProducts = products.filter((p) => p.sellerId === seller.id);
  const myOrders = orders.filter((o) => o.items.some((i) => i.sellerId === seller.id));
  const myPayments = payments.filter((p) => p.sellerId === seller.id);
  const grossSales = myPayments.reduce((s, p) => s + p.amount, 0);
  const totalComm = myPayments.reduce((s, p) => s + p.commissionAmount, 0);
  const netEarnings = Math.max(0, grossSales - totalComm);

  const handleQuickAddProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    addProduct({
      sku: `QB-${Math.floor(1000 + Math.random() * 9000)}`,
      category: pCat,
      sellerId: seller.id,
      brand: seller.name,
      name: { uz: pName.trim(), ru: pName.trim(), en: pName.trim() },
      tagline: { uz: seller.name, ru: seller.name, en: seller.name },
      description: { uz: pName.trim(), ru: pName.trim(), en: pName.trim() },
      unit: { uz: pUnit, ru: pUnit, en: pUnit },
      price: Math.max(0, Number(pPrice) || 0),
      images: [pImg],
      variants: ['#1F1B16'],
      specs: {},
      stock: Math.max(0, Number(pStock) || 0),
      isActive: true,
    });
    setPName('');
    setShowAdd(false);
    showToast(t.saved_ok);
  };

  const statusLabel = (s: OrderStatus) => {
    const m: Record<OrderStatus, string> = {
      new: t.status_new,
      confirmed: t.status_confirmed,
      processing: t.status_processing,
      shipped: t.status_shipped,
      delivered: t.status_delivered,
      cancelled: t.status_cancelled,
    };
    return m[s];
  };

  const tabs: { key: SellerTab; label: string; icon: typeof Store }[] = [
    { key: 'overview', label: t.sl_overview, icon: TrendingUp },
    { key: 'products', label: t.sl_products, icon: Package },
    { key: 'orders', label: t.sl_orders, icon: ShoppingBag },
    { key: 'payouts', label: t.sl_payouts, icon: Wallet },
    { key: 'profile', label: t.sl_profile, icon: Store },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-br from-forest-900 via-charcoal to-charcoal p-6 text-cream shadow-card-hover sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 ring-1 ring-emerald-400/30">
              <Store className="h-3.5 w-3.5" />
              {t.panel_seller}
            </span>
            <h1 className="font-display mt-3 flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              {seller.name}
              {seller.verified && <BadgeCheck className="h-6 w-6 text-emerald-400" />}
            </h1>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-cream/65">
              <MapPin className="h-3.5 w-3.5 text-primary-400" />
              {seller.city} · Commission: {seller.commissionRate}%
            </p>
          </div>
          <button
            onClick={() => {
              setTab('products');
              setShowAdd(true);
            }}
            className="flex items-center gap-2 rounded-full bg-primary-500 px-5 py-3 text-sm font-bold text-white hover:bg-primary-600"
          >
            <Plus className="h-4 w-4" />
            {t.ad_add_product}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">{t.bs_gmv}</p>
            <p className="font-display mt-1 text-lg font-extrabold">{formatUZS(grossSales, lang)}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">Net Earnings</p>
            <p className="font-display mt-1 text-lg font-extrabold text-emerald-300">
              {formatUZS(netEarnings, lang)}
            </p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">{t.sl_products}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{myProducts.length}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
            <p className="text-xs text-cream/60">{t.sl_orders}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{myOrders.length}</p>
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
            </button>
          );
        })}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <h2 className="font-display text-lg font-bold text-charcoal">{t.sl_orders}</h2>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {myOrders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-mono text-xs font-bold">{o.orderNumber}</p>
                    <p className="text-xs text-ink/60">{o.customerName} · {o.region}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${ORDER_STATUS_STYLES[o.status]}`}>
                    {statusLabel(o.status)}
                  </span>
                </li>
              ))}
              {myOrders.length === 0 && (
                <li className="py-6 text-center text-xs text-ink/50">{t.cl_no_orders}</li>
              )}
            </ul>
          </div>

          <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <h2 className="font-display text-lg font-bold text-charcoal">{t.sl_payouts}</h2>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between rounded-2xl bg-cream p-4">
                <span className="text-ink/70">{t.bs_gmv}</span>
                <b className="text-charcoal">{formatUZS(grossSales, lang)}</b>
              </div>
              <div className="flex justify-between rounded-2xl bg-cream p-4">
                <span className="text-ink/70">Platform Commission ({seller.commissionRate}%)</span>
                <b className="text-red-600">-{formatUZS(totalComm, lang)}</b>
              </div>
              <div className="flex justify-between rounded-2xl bg-forest-50 p-4 ring-1 ring-forest-200">
                <span className="font-bold text-forest-900">Net Payout Balance</span>
                <b className="font-display text-lg text-forest-800">{formatUZS(netEarnings, lang)}</b>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {tab === 'products' && (
        <div className="mt-6 space-y-5">
          {showAdd && (
            <form
              onSubmit={handleQuickAddProduct}
              className="anim-fade-up grid gap-3 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:grid-cols-2 lg:grid-cols-3"
            >
              <input required value={pName} onChange={(e) => setPName(e.target.value)} placeholder={t.ad_product_name} className="rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <select value={pCat} onChange={(e) => setPCat(e.target.value)} className="rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10">
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{pickLoc(c.name, lang)}</option>
                ))}
              </select>
              <input required type="number" min={0} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder={t.ad_price} className="rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input required type="number" min={0} value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder={t.ad_stock} className="rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pUnit} onChange={(e) => setPUnit(e.target.value)} placeholder={t.ad_unit} className="rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <button
                type="button"
                onClick={() => setCameraOpen(true)}
                className="flex items-center justify-center gap-2 rounded-xl bg-charcoal px-4 py-2.5 text-xs font-bold text-cream hover:bg-primary-600"
              >
                <Camera className="h-4 w-4" />
                {t.cam_open}
              </button>
              <div className="flex justify-end gap-2 sm:col-span-2 lg:col-span-3">
                <button type="button" onClick={() => setShowAdd(false)} className="rounded-full bg-cream px-5 py-2 text-xs font-bold">
                  {t.cancel}
                </button>
                <button type="submit" className="rounded-full bg-primary-500 px-6 py-2 text-xs font-bold text-white">
                  {t.save}
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                <tr>
                  <th className="px-3 py-2">{t.ad_product_name}</th>
                  <th className="px-3 py-2">{t.ad_price}</th>
                  <th className="px-3 py-2">{t.ad_stock}</th>
                  <th className="px-3 py-2">{t.sold}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {myProducts.map((p) => (
                  <tr key={p.id}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <SmartImage src={p.images[0]} alt={pickLoc(p.name, lang)} className="h-10 w-10 rounded-xl object-cover" />
                        <div>
                          <p className="font-bold text-charcoal">{pickLoc(p.name, lang)}</p>
                          <p className="text-xs text-ink/50">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 font-bold">{formatUZS(p.price, lang)}</td>
                    <td className="px-3">
                      <input
                        type="number"
                        min={0}
                        defaultValue={p.stock}
                        onBlur={(e) => {
                          updateProduct(p.id, { stock: Math.max(0, Number(e.target.value) || 0) });
                          showToast(t.saved_ok);
                        }}
                        className="w-24 rounded-lg bg-cream px-2.5 py-1 text-xs font-bold ring-1 ring-charcoal/10"
                      />
                    </td>
                    <td className="px-3 font-semibold text-ink/70">{p.sales}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">{t.full_name}</th>
                <th className="px-3 py-2">{t.region}</th>
                <th className="px-3 py-2">{t.total_label}</th>
                <th className="px-3 py-2">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {myOrders.map((o) => (
                <tr key={o.id}>
                  <td className="px-3 py-3 font-mono text-xs font-bold">
                    {o.orderNumber}
                    <p className="font-sans text-[11px] font-normal text-ink/50">{formatDateTime(o.createdAt, lang)}</p>
                  </td>
                  <td className="px-3 font-semibold">{o.customerName}</td>
                  <td className="px-3 text-xs text-ink/70">{o.region}</td>
                  <td className="whitespace-nowrap px-3 font-bold">{formatUZS(o.total, lang)}</td>
                  <td className="px-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${ORDER_STATUS_STYLES[o.status]}`}>
                      {statusLabel(o.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PAYOUTS */}
      {tab === 'payouts' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="px-3 py-2">Ref</th>
                <th className="px-3 py-2">Order</th>
                <th className="px-3 py-2">Gross</th>
                <th className="px-3 py-2">Commission</th>
                <th className="px-3 py-2">Net</th>
                <th className="px-3 py-2">{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {myPayments.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-3 font-mono text-xs">{p.reference}</td>
                  <td className="px-3 font-mono text-xs font-bold">{p.orderNumber}</td>
                  <td className="whitespace-nowrap px-3 font-bold">{formatUZS(p.amount, lang)}</td>
                  <td className="whitespace-nowrap px-3 text-red-600">-{formatUZS(p.commissionAmount, lang)}</td>
                  <td className="whitespace-nowrap px-3 font-bold text-forest-700">
                    {formatUZS(p.amount - p.commissionAmount, lang)}
                  </td>
                  <td className="px-3">
                    <span className="inline-flex items-center gap-1 rounded-full bg-cream px-2.5 py-0.5 text-xs font-bold">
                      <CreditCard className="h-3 w-3" />
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PROFILE */}
      {tab === 'profile' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateSeller(seller.id, { name: name.trim() || seller.name, city: city.trim(), phone: phone.trim() });
            showToast(t.saved_ok);
          }}
          className="mt-6 max-w-xl space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5"
        >
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">Store Name</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">Warehouse City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">{t.phone}</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm ring-1 ring-charcoal/10" />
          </div>
          <button type="submit" className="rounded-full bg-primary-500 px-7 py-2.5 text-sm font-bold text-white hover:bg-primary-600">
            {t.save}
          </button>
        </form>
      )}

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={(dataUrl) => {
          setPImg(dataUrl);
          showToast('📸 ' + t.saved_ok);
        }}
      />
    </div>
  );
}
