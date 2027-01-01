import {
  BadgeCheck,
  Briefcase,
  Package,
  Plus,
  Shield,
  ShoppingBag,
  Store,
  UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { OrderItemsPreview } from '@/components/OrderItemsPreview';
import {
  formatDateTime,
  formatUzPhone,
  formatUZS,
  ORDER_STATUS_STYLES,
  PAYMENT_METHOD_LABELS,
  pickLoc,
} from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { OrderStatus } from '@/types/marketplace';

type ManagerTab = 'overview' | 'admins' | 'orders' | 'sellers';

export function ManagerPanel() {
  const { lang, t } = useLang();
  const {
    currentUser,
    users,
    orders,
    products,
    sellers,
    upsertStaffGmail,
    updateUserStatus,
    updateUserRole,
    updateOrderStatus,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<ManagerTab>('overview');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminPhone, setAdminPhone] = useState('');
  const [formMsg, setFormMsg] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');

  const admins = users.filter((u) => u.role === 'admin');
  const clients = users.filter((u) => u.role === 'client');
  const pendingOrders = orders.filter((o) => o.status === 'new' || o.status === 'confirmed');
  const gmv = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);

  const handleAddAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg('');
    const email = adminEmail.trim().toLowerCase();
    const target = users.find((u) => u.email.toLowerCase() === email);
    // Managers CANNOT modify boss or manager accounts
    if (target && (target.role === 'boss' || target.role === 'manager')) {
      setFormMsg(t.mg_only_admin_note);
      return;
    }
    const res = upsertStaffGmail({
      email,
      fullName: adminName,
      phone: adminPhone,
      role: 'admin',
    });
    if (!res.ok) {
      setFormMsg(t.gm_invalid);
      return;
    }
    setAdminEmail('');
    setAdminName('');
    setAdminPhone('');
    showToast(res.created ? t.gm_added : t.gm_updated);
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

  const filteredOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);

  const tabs: { key: ManagerTab; label: string; icon: typeof Briefcase }[] = [
    { key: 'overview', label: t.ad_overview, icon: Briefcase },
    { key: 'admins', label: t.mg_admins, icon: Shield },
    { key: 'orders', label: t.ad_orders, icon: ShoppingBag },
    { key: 'sellers', label: t.ad_sellers, icon: Store },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      {/* Header Banner */}
      <div className="anim-fade-up rounded-3xl bg-gradient-to-br from-amber-900 via-charcoal to-charcoal p-6 text-cream shadow-card-hover sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
              <Briefcase className="h-3.5 w-3.5" />
              {t.panel_manager}
            </span>
            <h1 className="font-display mt-3 text-2xl font-extrabold sm:text-3xl">
              {t.mg_overview}
            </h1>
            <p className="mt-1 text-xs text-cream/60">{currentUser?.email}</p>
          </div>
          <button
            onClick={() => setTab('admins')}
            className="flex items-center gap-2 rounded-full bg-primary-500 px-5 py-3 text-sm font-bold text-white hover:bg-primary-600"
          >
            <UserPlus className="h-4 w-4" />
            {t.mg_add_admin}
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="anim-fade-up rounded-2xl bg-white/10 p-4 backdrop-blur transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-500/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)]" style={{ animationDelay: '0ms' }}>
            <p className="text-xs text-cream/60">{t.mg_admins}</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-amber-300">
              {admins.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className="anim-fade-up rounded-2xl bg-white/10 p-4 text-left backdrop-blur transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-500/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)] focus:outline-none focus:ring-2 focus:ring-primary-400"
            style={{ animationDelay: '70ms' }}
          >
            <p className="text-xs text-cream/60">{t.ad_orders}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              {orders.length}{' '}
              <span className="text-xs font-medium text-primary-300">
                ({pendingOrders.length} {t.pending})
              </span>
            </p>
          </button>
          <div className="anim-fade-up rounded-2xl bg-white/10 p-4 backdrop-blur transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-500/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)]" style={{ animationDelay: '140ms' }}>
            <p className="text-xs text-cream/60">{t.ad_products}</p>
            <p className="font-display mt-1 text-2xl font-extrabold">{products.length}</p>
          </div>
          <div className="anim-fade-up rounded-2xl bg-white/10 p-4 backdrop-blur transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-500/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)]" style={{ animationDelay: '210ms' }}>
            <p className="text-xs text-cream/60">{t.bs_gmv}</p>
            <p className="font-display mt-1 text-lg font-extrabold text-emerald-300 sm:text-xl">
              {formatUZS(gmv, lang)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 pb-2">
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
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-charcoal">{t.mg_admins}</h2>
              <button
                onClick={() => setTab('admins')}
                className="text-xs font-bold text-primary-600 hover:underline"
              >
                {t.add_new} →
              </button>
            </div>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {admins.map((a) => (
                <li key={a.id} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-bold text-charcoal">{a.fullName}</p>
                    <p className="text-xs text-ink/60">{a.email}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      a.status === 'active'
                        ? 'bg-forest-100 text-forest-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {a.status === 'active' ? t.active : t.suspended}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="anim-fade-up rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="group flex items-center gap-2 text-left"
              >
                <h2 className="font-display text-lg font-bold text-charcoal">{t.ad_orders}</h2>
                <span className="text-primary-600 transition-transform group-hover:translate-x-1">→</span>
              </button>
              <button
                onClick={() => setTab('orders')}
                className="text-xs font-bold text-primary-600 hover:underline"
              >
                {t.arrivals_all} →
              </button>
            </div>
            <ul className="mt-4 divide-y divide-charcoal/5 text-sm">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-charcoal">{o.orderNumber}</p>
                    <p className="text-xs text-ink/60">{o.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-charcoal">{formatUZS(o.total, lang)}</p>
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${ORDER_STATUS_STYLES[o.status]}`}
                    >
                      {statusLabel(o.status)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* ADMINS MANAGEMENT (Manager can add & manage ONLY Admin Gmail accounts) */}
      {tab === 'admins' && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleAddAdmin}
            className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5"
          >
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-charcoal">
              <UserPlus className="h-5 w-5 text-primary-500" />
              {t.mg_add_admin}
            </h2>
            <p className="mt-1 text-xs text-ink/60">{t.mg_admins_sub}</p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@gmail.com *"
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <input
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder={t.gm_name}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <input
                type="tel"
                inputMode="numeric"
                maxLength={17}
                value={adminPhone}
                onChange={(e) => setAdminPhone(formatUzPhone(e.target.value))}
                placeholder="+998 90 123 45 67"
                className="rounded-xl bg-cream px-4 py-2.5 font-mono text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-full bg-primary-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-600"
              >
                <Plus className="h-4 w-4" />
                {t.gm_add_btn}
              </button>
            </div>
            {formMsg && (
              <p className="mt-3 text-xs font-semibold text-red-600">{formMsg}</p>
            )}
          </form>

          <div className="overflow-x-auto rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <h3 className="font-display text-base font-bold text-charcoal">
              {t.role_admin} ({admins.length})
            </h3>
            <table className="mt-4 w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                <tr>
                  <th className="px-3 py-2">{t.full_name}</th>
                  <th className="px-3 py-2">{t.email}</th>
                  <th className="px-3 py-2">{t.status}</th>
                  <th className="px-3 py-2 text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {admins.map((a) => (
                  <tr key={a.id}>
                    <td className="px-3 py-3 font-semibold text-charcoal">{a.fullName}</td>
                    <td className="px-3 text-xs text-ink/70">{a.email}</td>
                    <td className="px-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          a.status === 'active'
                            ? 'bg-forest-100 text-forest-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {a.status === 'active' ? t.active : t.suspended}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 text-right space-x-2">
                      <button
                        onClick={() =>
                          updateUserStatus(a.id, a.status === 'active' ? 'suspended' : 'active')
                        }
                        className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-charcoal ring-1 ring-charcoal/10 hover:bg-primary-50"
                      >
                        {a.status === 'active' ? t.suspended : t.active}
                      </button>
                      <button
                        onClick={() => {
                          updateUserRole(a.id, 'client');
                          showToast(t.gm_updated);
                        }}
                        className="rounded-full bg-red-50 px-3 py-1 text-xs font-bold text-red-600 hover:bg-red-100"
                      >
                        → {t.role_client}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {clients.length > 0 && (
              <>
                <h3 className="font-display mt-8 text-base font-bold text-charcoal">
                  {t.role_client} → {t.role_admin}
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {clients.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-cream p-3.5 ring-1 ring-charcoal/5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-charcoal">{c.fullName}</p>
                        <p className="truncate text-xs text-ink/60">{c.email}</p>
                      </div>
                      <button
                        onClick={() => {
                          updateUserRole(c.id, 'admin');
                          showToast(t.gm_updated);
                        }}
                        className="shrink-0 rounded-full bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700"
                      >
                        + {t.role_admin}
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* ORDERS */}
      {tab === 'orders' && (
        <div className="mt-6 space-y-4">
          <div className="rail flex gap-2 overflow-x-auto pb-1">
            {['all', 'new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'].map((s) => (
              <button
                key={s}
                onClick={() => setOrderFilter(s)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${
                  orderFilter === s ? 'bg-charcoal text-cream' : 'bg-white text-ink ring-1 ring-charcoal/10'
                }`}
              >
                {s === 'all' ? t.cat_all : statusLabel(s as OrderStatus)}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
            <table className="w-full min-w-[1060px] text-left text-sm">
              <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">{t.full_name}</th>
                  <th className="px-3 py-2">{t.ad_products}</th>
                  <th className="px-3 py-2">{t.region}</th>
                  <th className="px-3 py-2">{t.payment_method}</th>
                  <th className="px-3 py-2">{t.total_label}</th>
                  <th className="px-3 py-2">{t.ad_update_status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="px-3 py-3">
                      <p className="font-mono text-xs font-bold">{o.orderNumber}</p>
                      <p className="text-[11px] text-ink/50">{formatDateTime(o.createdAt, lang)}</p>
                    </td>
                    <td className="px-3">
                      <p className="font-semibold text-charcoal">{o.customerName}</p>
                      <p className="text-xs text-ink/50">{o.customerPhone}</p>
                    </td>
                    <td className="px-3"><OrderItemsPreview items={o.items} /></td>
                    <td className="px-3 text-xs text-ink/70">{o.region}</td>
                    <td className="px-3 text-xs font-semibold">
                      {pickLoc(PAYMENT_METHOD_LABELS[o.paymentMethod], lang)}
                    </td>
                    <td className="whitespace-nowrap px-3 font-bold">{formatUZS(o.total, lang)}</td>
                    <td className="px-3">
                      <select
                        value={o.status}
                        onChange={(e) => {
                          updateOrderStatus(o.id, e.target.value as OrderStatus);
                          showToast(t.saved_ok);
                        }}
                        className="rounded-xl bg-cream px-3 py-1.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10"
                      >
                        {(['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map(
                          (st) => (
                            <option key={st} value={st}>
                              {statusLabel(st)}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SELLERS */}
      {tab === 'sellers' && (
        <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sellers.map((s) => (
            <div key={s.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
              <p className="flex items-center gap-1.5 font-display text-lg font-bold text-charcoal">
                {s.name}
                {s.verified && <BadgeCheck className="h-4.5 w-4.5 text-forest-600" />}
              </p>
              <p className="mt-1 text-xs text-ink/60">{s.city} · {s.phone}</p>
              <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">
                <Package className="h-3.5 w-3.5" />
                {products.filter((p) => p.sellerId === s.id).length} products · {s.commissionRate}%
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
