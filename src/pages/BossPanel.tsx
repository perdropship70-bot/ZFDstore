import {
  BarChart3,
  Crown,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  ShoppingBag,
  Store,
  TrendingUp,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { OrderItemsPreview } from '@/components/OrderItemsPreview';
import { exportToPDF, formatDate, formatShortUZS, formatUZS, pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { OrderStatus, UserRole } from '@/types/marketplace';

type BossTab = 'overview' | 'orders' | 'sellers' | 'team' | 'reports';

export function BossPanel() {
  const { lang, t } = useLang();
  const {
    orders,
    products,
    categories,
    sellers,
    users,
    payments,
    settings,
    updateSeller,
    updateOrderStatus,
    updateUserRole,
    upsertStaffGmail,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<BossTab>('overview');
  const [gmEmail, setGmEmail] = useState('');
  const [gmName, setGmName] = useState('');
  const [gmRole, setGmRole] = useState<UserRole>('manager');
  const [gmError, setGmError] = useState('');
  const [teamSearch, setTeamSearch] = useState('');
  const [teamRoleFilter, setTeamRoleFilter] = useState<'all' | UserRole>('all');

  const filteredUsers = useMemo(() => {
    const q = teamSearch.trim().toLowerCase();
    return users.filter((u) => {
      if (teamRoleFilter !== 'all' && u.role !== teamRoleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.authProvider.toLowerCase().includes(q)
      );
    });
  }, [users, teamSearch, teamRoleFilter]);

  const handleAddStaffGmail = (e: React.FormEvent) => {
    e.preventDefault();
    setGmError('');
    const res = upsertStaffGmail({ email: gmEmail, fullName: gmName, role: gmRole });
    if (!res.ok) {
      setGmError(res.errorKey === 'bs_last_boss_err' ? t.bs_last_boss_err : t.gm_invalid);
      return;
    }
    setGmEmail('');
    setGmName('');
    showToast(res.created ? t.gm_added : t.gm_updated);
  };

  // Executive KPIs
  const metrics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const gmv = validOrders.reduce((s, o) => s + o.total, 0);
    const commission = validOrders.reduce((s, o) => s + o.commissionTotal, 0);
    const aov = validOrders.length > 0 ? Math.round(gmv / validOrders.length) : 0;
    const delivered = validOrders.filter((o) => o.status === 'delivered').length;
    const fulfillmentRate =
      validOrders.length > 0 ? Math.round((delivered / validOrders.length) * 100) : 0;
    const activeSellers = sellers.filter((s) => s.status === 'active').length;
    const customers = users.filter((u) => u.role === 'client').length;
    return { gmv, commission, aov, fulfillmentRate, activeSellers, customers, orderCount: validOrders.length };
  }, [orders, sellers, users]);

  // Revenue by day (last 7 buckets from orders)
  const revenueByDay = useMemo(() => {
    const buckets: { label: string; value: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: '2-digit', month: 'short' });
      const sum = orders
        .filter((o) => o.status !== 'cancelled' && o.createdAt.slice(0, 10) === key)
        .reduce((s, o) => s + o.total, 0);
      buckets.push({ label, value: sum });
    }
    const max = Math.max(...buckets.map((b) => b.value), 1);
    return { buckets, max };
  }, [orders, lang]);

  // Revenue by category
  const categoryRevenue = useMemo(() => {
    const map = new Map<string, number>();
    orders
      .filter((o) => o.status !== 'cancelled')
      .forEach((o) => {
        o.items.forEach((it) => {
          const prod = products.find((p) => p.id === it.productId);
          const catSlug = prod?.category || 'other';
          map.set(catSlug, (map.get(catSlug) || 0) + it.price * it.quantity);
        });
      });
    const rows = Array.from(map.entries())
      .map(([slug, rev]) => {
        const cat = categories.find((c) => c.slug === slug);
        return { slug, label: cat ? pickLoc(cat.name, lang) : slug, rev };
      })
      .sort((a, b) => b.rev - a.rev);
    const max = Math.max(...rows.map((r) => r.rev), 1);
    return { rows, max };
  }, [orders, products, categories, lang]);

  // Orders by status
  const statusBreakdown = useMemo(() => {
    const statuses: OrderStatus[] = ['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const total = Math.max(orders.length, 1);
    return statuses.map((s) => {
      const count = orders.filter((o) => o.status === s).length;
      return { status: s, count, pct: Math.round((count / total) * 100) };
    });
  }, [orders]);

  // Seller Performance
  const sellerStats = useMemo(() => {
    return sellers
      .map((s) => {
        const sPayments = payments.filter((p) => p.sellerId === s.id);
        const rev = sPayments.reduce((sum, p) => sum + p.amount, 0);
        const comm = sPayments.reduce((sum, p) => sum + p.commissionAmount, 0);
        const prodCount = products.filter((p) => p.sellerId === s.id).length;
        return { ...s, rev, comm, prodCount, txCount: sPayments.length };
      })
      .sort((a, b) => b.rev - a.rev);
  }, [sellers, payments, products]);

  // Top products
  const topProducts = useMemo(
    () =>
      [...products]
        .sort((a, b) => b.sales * b.price - a.sales * a.price)
        .slice(0, 6),
    [products]
  );

  const exportReportPDF = (title: string, headers: string[], rows: (string | number)[][]) => {
    const opened = exportToPDF(title, headers, rows);
    showToast(
      opened
        ? lang === 'ru'
          ? 'Окно печати открыто — выберите «Сохранить как PDF».'
          : lang === 'en'
            ? 'Print window opened — choose Save as PDF.'
            : 'Chop etish oynasi ochildi — PDF sifatida saqlashni tanlang.'
        : lang === 'ru'
          ? 'Окно PDF заблокировано. Разрешите всплывающие окна и повторите.'
          : lang === 'en'
            ? 'The PDF window was blocked. Allow pop-ups and try again.'
            : 'PDF oynasi bloklandi. Pop-up oynalariga ruxsat bering va qayta urinib ko‘ring.'
    );
  };

  const exportOrders = () => {
    exportReportPDF(
      t.bs_export_orders,
      ['Order #', 'Date', 'Customer', 'Phone', 'Region', 'Status', 'Payment', 'Subtotal (UZS)', 'Discount (UZS)', 'Delivery (UZS)', 'Commission (UZS)', 'Total (UZS)'],
      orders.map((o) => [
        o.orderNumber,
        o.createdAt.slice(0, 10),
        o.customerName,
        o.customerPhone,
        o.region,
        o.status,
        o.paymentMethod,
        o.subtotal,
        o.discount,
        o.deliveryFee,
        o.commissionTotal,
        o.total,
      ])
    );
  };

  const exportRevenue = () => {
    exportReportPDF(
      t.bs_export_revenue,
      ['Ref', 'Order #', 'Seller', 'Method', 'Status', 'Gross Amount (UZS)', 'Commission (UZS)', 'Date'],
      payments.map((p) => [
        p.reference,
        p.orderNumber,
        sellers.find((s) => s.id === p.sellerId)?.name || p.sellerId,
        p.method,
        p.status,
        p.amount,
        p.commissionAmount,
        p.createdAt.slice(0, 10),
      ])
    );
  };

  const exportSellers = () => {
    exportReportPDF(
      t.bs_export_sellers,
      ['Seller', 'City', 'Status', 'Verified', 'Commission %', 'Products', 'Gross Revenue (UZS)', 'Platform Commission (UZS)'],
      sellerStats.map((s) => [s.name, s.city, s.status, s.verified ? 'Yes' : 'No', s.commissionRate, s.prodCount, s.rev, s.comm])
    );
  };

  const exportInventory = () => {
    exportReportPDF(
      t.bs_export_inventory,
      ['SKU', 'Name (UZ)', 'Category', 'Brand', 'Price (UZS)', 'Stock', 'Sales', 'Active'],
      products.map((p) => [p.sku, p.name.uz, p.category, p.brand, p.price, p.stock, p.sales, p.isActive ? 'Yes' : 'No'])
    );
  };

  const tabs: { key: BossTab; label: string; icon: typeof TrendingUp }[] = [
    { key: 'overview', label: t.bs_analytics, icon: BarChart3 },
    { key: 'orders', label: t.ad_orders, icon: ShoppingBag },
    { key: 'sellers', label: t.bs_sellers, icon: Store },
    { key: 'team', label: t.bs_team, icon: Users },
    { key: 'reports', label: t.bs_reports, icon: FileSpreadsheet },
  ];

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

  return (
    <div className="mx-auto max-w-7xl px-4 pb-20 pt-28 sm:px-6">
      {/* Executive Header */}
      <div className="anim-fade-up rounded-3xl bg-gradient-to-br from-forest-900 via-charcoal to-charcoal p-6 text-cream shadow-card-hover sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-primary-300 ring-1 ring-primary-400/30">
              <Crown className="h-3.5 w-3.5" />
              {t.panel_boss}
            </span>
            <h1 className="font-display mt-3 text-2xl font-extrabold sm:text-3xl">
              {settings.brandName} — {t.bs_overview}
            </h1>
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-bold text-cream ring-1 ring-white/20 hover:bg-white/20 print:hidden"
          >
            <Printer className="h-4 w-4" />
            {t.bs_print_report}
          </button>
        </div>

        {/* Executive KPI Grid */}
        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
          {[
            { label: t.bs_gmv, value: formatUZS(metrics.gmv, lang), accent: 'text-primary-300' },
            { label: t.bs_commission, value: formatUZS(metrics.commission, lang), accent: 'text-emerald-300' },
            { label: t.bs_aov, value: formatUZS(metrics.aov, lang), accent: 'text-cream' },
            { label: t.bs_fulfillment, value: `${metrics.fulfillmentRate}%`, accent: 'text-emerald-300' },
            { label: t.bs_active_sellers, value: String(metrics.activeSellers), accent: 'text-cream' },
            { label: t.bs_customers, value: String(metrics.customers), accent: 'text-cream' },
          ].map((k, index) => (
            <div
              key={k.label}
              className="anim-fade-up rounded-2xl bg-white/10 p-4 backdrop-blur transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-500/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)]"
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <p className="text-[11px] font-medium text-cream/60">{k.label}</p>
              <p className={`font-display mt-1 text-base font-extrabold sm:text-lg ${k.accent}`}>
                {k.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 pb-2 print:hidden">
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

      {/* ANALYTICS OVERVIEW */}
      {tab === 'overview' && (
        <div className="mt-6 space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Revenue Trend SVG Bar Chart */}
            <div className="anim-fade-up rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
              <h2 className="font-display text-lg font-bold text-charcoal">{t.bs_rev_trend}</h2>
              <div className="mt-6 flex h-52 items-end justify-between gap-2">
                {revenueByDay.buckets.map((b) => {
                  const pct = Math.max(4, Math.round((b.value / revenueByDay.max) * 100));
                  return (
                    <div key={b.label} className="group flex flex-1 flex-col items-center gap-2">
                      <span className="text-[10px] font-bold text-primary-700 opacity-0 transition-opacity group-hover:opacity-100">
                        {formatShortUZS(b.value, lang)}
                      </span>
                      <div className="flex h-36 w-full items-end">
                        <div
                          className="w-full rounded-t-xl bg-gradient-to-t from-primary-600 to-primary-400 transition-all duration-500 group-hover:from-charcoal group-hover:to-primary-500"
                          style={{ height: `${b.value > 0 ? pct : 4}%` }}
                          title={formatUZS(b.value, lang)}
                        />
                      </div>
                      <span className="text-[10px] font-semibold text-ink/50">{b.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category Revenue Breakdown */}
            <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
              <h2 className="font-display text-lg font-bold text-charcoal">{t.bs_cat_breakdown}</h2>
              <div className="mt-5 space-y-4">
                {categoryRevenue.rows.slice(0, 6).map((row) => (
                  <div key={row.slug}>
                    <div className="flex justify-between text-xs font-bold">
                      <span className="text-charcoal">{row.label}</span>
                      <span className="text-primary-600">{formatUZS(row.rev, lang)}</span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-cream">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-forest-600 to-primary-500 transition-all duration-500"
                        style={{ width: `${Math.max(4, (row.rev / categoryRevenue.max) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Orders by status */}
            <div className="anim-fade-up rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
              <button
                type="button"
                onClick={() => setTab('orders')}
                className="group flex items-center gap-2 text-left"
              >
                <span className="font-display text-lg font-bold text-charcoal">{t.bs_status_breakdown}</span>
                <span className="text-primary-600 transition-transform group-hover:translate-x-1">→</span>
              </button>
              <div className="mt-4 space-y-3">
                {statusBreakdown.map((st) => (
                  <div key={st.status} className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-medium text-ink/80">{statusLabel(st.status)}</span>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-24 overflow-hidden rounded-full bg-cream">
                        <div className="h-full rounded-full bg-primary-500" style={{ width: `${st.pct}%` }} />
                      </div>
                      <span className="w-8 text-right font-mono text-xs font-bold">{st.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Products */}
            <div className="overflow-x-auto rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 lg:col-span-2">
              <h2 className="font-display text-lg font-bold text-charcoal">{t.bs_top_products}</h2>
              <table className="mt-4 w-full min-w-[460px] text-left text-sm">
                <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                  <tr>
                    <th className="py-2">{t.ad_product_name}</th>
                    <th>{t.sold}</th>
                    <th className="text-right">{t.bs_gmv}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  {topProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="py-2.5 font-semibold text-charcoal">{pickLoc(p.name, lang)}</td>
                      <td className="text-ink/70">{p.sales.toLocaleString('ru-RU')}</td>
                      <td className="text-right font-bold text-primary-700">
                        {formatUZS(p.sales * p.price, lang)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'orders' && (
        <div className="anim-fade-up mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <h2 className="font-display mb-4 text-lg font-bold text-charcoal">{t.ad_orders}</h2>
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="px-3 py-2">#</th>
                <th className="px-3 py-2">{t.full_name}</th>
                <th className="px-3 py-2">{t.ad_products}</th>
                <th className="px-3 py-2">{t.region}</th>
                <th className="px-3 py-2">{t.total_label}</th>
                <th className="px-3 py-2">{t.ad_update_status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-3 py-3">
                    <p className="font-mono text-xs font-bold">{order.orderNumber}</p>
                    <p className="text-[11px] text-ink/50">{formatDate(order.createdAt, lang)}</p>
                  </td>
                  <td className="px-3 font-semibold text-charcoal">{order.customerName}</td>
                  <td className="px-3"><OrderItemsPreview items={order.items} /></td>
                  <td className="px-3 text-ink/70">{order.region}</td>
                  <td className="whitespace-nowrap px-3 font-bold">{formatUZS(order.total, lang)}</td>
                  <td className="px-3">
                    <select
                      value={order.status}
                      onChange={(e) => {
                        updateOrderStatus(order.id, e.target.value as OrderStatus);
                        showToast(t.saved_ok);
                      }}
                      className="rounded-xl bg-cream px-3 py-1.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10"
                    >
                      {(['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((status) => (
                        <option key={status} value={status}>{statusLabel(status)}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* SELLER PERFORMANCE */}
      {tab === 'sellers' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="py-2">{t.ad_sellers}</th>
                <th>Products</th>
                <th>{t.bs_gmv}</th>
                <th>{t.bs_commission}</th>
                <th>{t.bs_commission_rate}</th>
                <th>{t.status}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {sellerStats.map((s) => (
                <tr key={s.id}>
                  <td className="py-3">
                    <p className="font-bold text-charcoal">{s.name}</p>
                    <p className="text-xs text-ink/50">{s.city} · ★ {s.rating.toFixed(1)}</p>
                  </td>
                  <td>{s.prodCount}</td>
                  <td className="font-bold">{formatUZS(s.rev, lang)}</td>
                  <td className="font-bold text-forest-700">{formatUZS(s.comm, lang)}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      step={0.5}
                      defaultValue={s.commissionRate}
                      onBlur={(e) => {
                        const val = Math.min(50, Math.max(0, Number(e.target.value) || 0));
                        updateSeller(s.id, { commissionRate: val });
                        showToast(t.saved_ok);
                      }}
                      className="w-20 rounded-lg bg-cream px-2 py-1 text-xs font-bold ring-1 ring-charcoal/10"
                    />{' '}
                    %
                  </td>
                  <td>
                    <button
                      onClick={() => updateSeller(s.id, { status: s.status === 'active' ? 'suspended' : 'active' })}
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        s.status === 'active' ? 'bg-forest-100 text-forest-800' : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {s.status === 'active' ? t.active : t.suspended}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TEAM / ROLE GOVERNANCE (Boss can add Boss, Manager, Admin, Client Gmail accounts) */}
      {tab === 'team' && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleAddStaffGmail}
            className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5"
          >
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-charcoal">
              <UserPlus className="h-5 w-5 text-primary-500" />
              {t.gm_add_title}
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="email"
                required
                value={gmEmail}
                onChange={(e) => setGmEmail(e.target.value)}
                placeholder="user@gmail.com *"
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <input
                value={gmName}
                onChange={(e) => setGmName(e.target.value)}
                placeholder={t.gm_name}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              <select
                value={gmRole}
                onChange={(e) => setGmRole(e.target.value as UserRole)}
                className="rounded-xl bg-cream px-4 py-2.5 text-sm font-bold text-charcoal outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              >
                <option value="boss">{t.role_boss}</option>
                <option value="manager">{t.role_manager}</option>
                <option value="admin">{t.role_admin}</option>
                <option value="seller">{t.role_seller}</option>
                <option value="client">{t.role_client}</option>
              </select>
              <button
                type="submit"
                className="flex items-center justify-center gap-2 rounded-full bg-primary-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-600"
              >
                <Plus className="h-4 w-4" />
                {t.gm_add_btn}
              </button>
            </div>
            {gmError && <p className="mt-3 text-xs font-semibold text-red-600">{gmError}</p>}
          </form>

          <div className="rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500" />
                <input
                  value={teamSearch}
                  onChange={(e) => setTeamSearch(e.target.value)}
                  placeholder={t.bs_search_users}
                  className="w-full rounded-full bg-cream py-2.5 pl-10 pr-9 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                />
                {teamSearch && (
                  <button
                    type="button"
                    onClick={() => setTeamSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink/40 hover:bg-white hover:text-charcoal"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'boss', 'manager', 'admin', 'client'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setTeamRoleFilter(r)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition-all ${
                      teamRoleFilter === r
                        ? 'bg-primary-500 text-white shadow-card'
                        : 'bg-cream text-ink ring-1 ring-charcoal/10 hover:text-primary-600'
                    }`}
                  >
                    {r === 'all' ? `${t.cat_all} (${users.length})` : r}
                  </button>
                ))}
              </div>
            </div>

            <p className="mb-3 text-xs font-semibold text-ink/50">
              {filteredUsers.length} / {users.length} accounts
            </p>

            <div className="max-w-full overflow-x-auto pb-2">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                  <tr>
                    <th className="px-3 py-2">{t.full_name}</th>
                    <th className="px-3 py-2">{t.email}</th>
                    <th className="px-3 py-2">{t.phone}</th>
                    <th className="px-3 py-2">Auth</th>
                    <th className="px-3 py-2">{t.bs_reg_date}</th>
                    <th className="px-3 py-2">{t.status}</th>
                    <th className="px-3 py-2">Role (Boss control)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/5">
                  {filteredUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary-100 text-xs font-bold uppercase text-primary-700">
                            {u.fullName.charAt(0)}
                          </span>
                          <span className="font-semibold text-charcoal">{u.fullName}</span>
                        </div>
                      </td>
                      <td className="px-3 font-mono text-xs text-ink/80">{u.email}</td>
                      <td className="px-3 text-xs text-ink/60">{u.phone || '—'}</td>
                      <td className="px-3 text-xs uppercase text-ink/50">{u.authProvider}</td>
                      <td className="whitespace-nowrap px-3 text-xs text-ink/60">
                        {formatDate(u.createdAt, lang)}
                      </td>
                      <td className="px-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            u.status === 'active'
                              ? 'bg-forest-100 text-forest-800'
                              : 'bg-red-100 text-red-700'
                          }`}
                        >
                          {u.status === 'active' ? t.active : t.suspended}
                        </span>
                      </td>
                      <td className="px-3">
                        <select
                          value={u.role}
                          onChange={(e) => {
                            const res = updateUserRole(u.id, e.target.value as UserRole);
                            if (!res.ok && res.errorKey === 'bs_last_boss_err') {
                              showToast(t.bs_last_boss_err);
                            } else {
                              showToast(t.saved_ok);
                            }
                          }}
                          className="rounded-xl bg-cream px-3 py-1.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10"
                        >
                          <option value="client">{t.role_client}</option>
                          <option value="seller">{t.role_seller}</option>
                          <option value="admin">{t.role_admin}</option>
                          <option value="manager">{t.role_manager}</option>
                          <option value="boss">{t.role_boss}</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-10 text-center text-sm text-ink/50">
                        {t.empty_catalog_title}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* REPORTS */}
      {tab === 'reports' && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: t.bs_export_orders, desc: `${orders.length} records`, fn: exportOrders },
            { title: t.bs_export_revenue, desc: `${payments.length} ledger rows`, fn: exportRevenue },
            { title: t.bs_export_sellers, desc: `${sellers.length} suppliers`, fn: exportSellers },
            { title: t.bs_export_inventory, desc: `${products.length} SKUs`, fn: exportInventory },
          ].map((r) => (
            <button
              key={r.title}
              onClick={r.fn}
              className="group flex flex-col items-start gap-3 rounded-3xl bg-white p-6 text-left shadow-card ring-1 ring-charcoal/5 transition-all hover:-translate-y-1 hover:shadow-card-hover"
            >
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-primary-100 text-primary-600 transition-colors group-hover:bg-primary-500 group-hover:text-white">
                <Printer className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display font-bold text-charcoal">{r.title}</p>
                <p className="mt-0.5 text-xs text-ink/60">{r.desc} · PDF</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
