import {
  BadgeCheck,
  Camera,
  CreditCard,
  Edit3,
  FolderKanban,
  LayoutDashboard,
  Link2,
  Package,
  Plus,
  Search,
  Settings,
  Shield,
  ShoppingBag,
  Star,
  Store,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { CameraCaptureModal } from '@/components/ui/CameraCaptureModal';
import { OrderItemsPreview } from '@/components/OrderItemsPreview';
import {
  formatDateTime,
  formatUZS,
  ORDER_STATUS_STYLES,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_STYLES,
  pickLoc,
} from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { OrderStatus, PaymentStatus, Product } from '@/types/marketplace';
import { SmartImage } from '@/components/ui/SmartImage';

type AdminTab = 'overview' | 'products' | 'discounts' | 'categories' | 'orders' | 'users' | 'sellers' | 'payments' | 'settings';

export function AdminPanel() {
  const { lang, t } = useLang();
  const {
    products,
    categories,
    sellers,
    users,
    orders,
    payments,
    settings,
    addProduct,
    updateProduct,
    deleteProduct,
    addCategory,
    updateCategory,
    deleteCategory,
    addSeller,
    updateSeller,
    updateOrderStatus,
    updateUserStatus,
    updatePaymentStatus,
    updateSettings,
    showToast,
  } = useMarketplace();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [userSearch, setUserSearch] = useState('');
  const [prodSearch, setProdSearch] = useState('');
  const [prodCatFilter, setProdCatFilter] = useState('all');
  const [prodLowStockOnly, setProdLowStockOnly] = useState(false);
  const [discountPrices, setDiscountPrices] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSaveDiscount = (e: React.FormEvent<HTMLFormElement>, product: Product) => {
    e.preventDefault();
    const rawOldPrice = discountPrices[product.id] ?? '';
    const oldPrice = Number(rawOldPrice);
    if (!rawOldPrice || !Number.isFinite(oldPrice) || oldPrice <= product.price) {
      showToast(t.ad_discount_invalid);
      return;
    }
    updateProduct(product.id, { oldPrice });
    showToast(t.saved_ok);
  };

  const handleFilesSelected = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const raw = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const maxW = 960;
          const scale = img.width > maxW ? maxW / img.width : 1;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const compressed = canvas.toDataURL('image/jpeg', 0.78);
            setPImages((prev) => [...prev, compressed]);
          } else {
            setPImages((prev) => [...prev, raw]);
          }
        };
        img.onerror = () => setPImages((prev) => [...prev, raw]);
        img.src = raw;
      };
      reader.readAsDataURL(file);
    });
    showToast(t.saved_ok);
  };

  // Product modal state
  const [showProdForm, setShowProdForm] = useState(false);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [pNameUz, setPNameUz] = useState('');
  const [pNameRu, setPNameRu] = useState('');
  const [pNameEn, setPNameEn] = useState('');
  const [pTagUz, setPTagUz] = useState('');
  const [pTagRu, setPTagRu] = useState('');
  const [pTagEn, setPTagEn] = useState('');
  const [pDescUz, setPDescUz] = useState('');
  const [pDescRu, setPDescRu] = useState('');
  const [pDescEn, setPDescEn] = useState('');
  const [pCategory, setPCategory] = useState('cement');
  const [pSeller, setPSeller] = useState(sellers[0]?.id || '');
  const [pBrand, setPBrand] = useState('');
  const [pSku, setPSku] = useState('');
  const [pUnitUz, setPUnitUz] = useState('dona');
  const [pUnitRu, setPUnitRu] = useState('шт');
  const [pUnitEn, setPUnitEn] = useState('pcs');
  const [pBadge, setPBadge] = useState('');
  const [pPrice, setPPrice] = useState('100000');
  const [pOldPrice, setPOldPrice] = useState('');
  const [pStock, setPStock] = useState('50');
  const [pActive, setPActive] = useState(true);
  const [pImages, setPImages] = useState<string[]>([]);
  const [pImageUrlInput, setPImageUrlInput] = useState('');
  const [cameraOpen, setCameraOpen] = useState(false);
  const [pSpecs, setPSpecs] = useState<{ key: string; value: string }[]>([]);
  const [pVariants, setPVariants] = useState<string[]>(['#1F1B16', '#F97316']);
  const [pColorInput, setPColorInput] = useState('#F97316');

  // Category form state
  const [cSlug, setCSlug] = useState('');
  const [cUz, setCUz] = useState('');
  const [cRu, setCRu] = useState('');
  const [cEn, setCEn] = useState('');

  // Seller form state
  const [sName, setSName] = useState('');
  const [sCity, setSCity] = useState('Toshkent');
  const [sPhone, setSPhone] = useState('');
  const [sEmail, setSEmail] = useState('');
  const [sComm, setSComm] = useState('8');

  // Settings form state
  const [stBrand, setStBrand] = useState(settings.brandName);
  const [stPhone, setStPhone] = useState(settings.hotlinePhone);
  const [stEmail, setStEmail] = useState(settings.supportEmail);
  const [stAddr, setStAddr] = useState(settings.address);
  const [stThreshold, setStThreshold] = useState(String(settings.freeDeliveryThreshold));
  const [stFee, setStFee] = useState(String(settings.standardDeliveryFee));
  const [stComm, setStComm] = useState(String(settings.defaultCommissionRate));
  const [stAnnUz, setStAnnUz] = useState(settings.announcement.uz);
  const [stAnnRu, setStAnnRu] = useState(settings.announcement.ru);
  const [stAnnEn, setStAnnEn] = useState(settings.announcement.en);
  const [stMaint, setStMaint] = useState(settings.maintenanceMode);
  // Single Merchant Bank Account & Payment Gateways
  const [baLegal, setBaLegal] = useState(settings.bankAccount.legalName);
  const [baBank, setBaBank] = useState(settings.bankAccount.bankName);
  const [baAccount, setBaAccount] = useState(settings.bankAccount.accountNumber);
  const [baMfo, setBaMfo] = useState(settings.bankAccount.mfo);
  const [baStir, setBaStir] = useState(settings.bankAccount.stir);
  const [baOked, setBaOked] = useState(settings.bankAccount.oked);
  const [baPayme, setBaPayme] = useState(settings.bankAccount.paymeMerchantId);
  const [baClickId, setBaClickId] = useState(settings.bankAccount.clickMerchantId);
  const [baClickSvc, setBaClickSvc] = useState(settings.bankAccount.clickServiceId);
  const [baUzum, setBaUzum] = useState(settings.bankAccount.uzumMerchantId);
  const [baMode, setBaMode] = useState<'test' | 'live'>(settings.bankAccount.mode);

  const openNewProduct = () => {
    setEditingProdId(null);
    setPNameUz('');
    setPNameRu('');
    setPNameEn('');
    setPTagUz('');
    setPTagRu('');
    setPTagEn('');
    setPDescUz('');
    setPDescRu('');
    setPDescEn('');
    setPCategory(categories[0]?.slug || 'cement');
    setPSeller(sellers[0]?.id || '');
    setPBrand('');
    setPSku(`QB-${Math.floor(1000 + Math.random() * 9000)}`);
    setPUnitUz('dona');
    setPUnitRu('шт');
    setPUnitEn('pcs');
    setPBadge('');
    setPPrice('100000');
    setPOldPrice('');
    setPStock('50');
    setPActive(true);
    setPImages([]);
    setPImageUrlInput('');
    setPSpecs([{ key: 'Standart', value: 'GOST' }]);
    setPVariants(['#1F1B16', '#F97316']);
    setShowProdForm(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProdId(p.id);
    setPNameUz(p.name.uz);
    setPNameRu(p.name.ru);
    setPNameEn(p.name.en);
    setPTagUz(p.tagline.uz);
    setPTagRu(p.tagline.ru);
    setPTagEn(p.tagline.en);
    setPDescUz(p.description.uz);
    setPDescRu(p.description.ru);
    setPDescEn(p.description.en);
    setPCategory(p.category);
    setPSeller(p.sellerId);
    setPBrand(p.brand);
    setPSku(p.sku);
    setPUnitUz(p.unit.uz);
    setPUnitRu(p.unit.ru);
    setPUnitEn(p.unit.en);
    setPBadge(p.badge?.uz || '');
    setPPrice(String(p.price));
    setPOldPrice(p.oldPrice ? String(p.oldPrice) : '');
    setPStock(String(p.stock));
    setPActive(p.isActive);
    setPImages([...p.images]);
    setPImageUrlInput('');
    setPSpecs(Object.entries(p.specs || {}).map(([key, value]) => ({ key, value })));
    setPVariants(p.variants?.length ? [...p.variants] : ['#1F1B16', '#F97316']);
    setShowProdForm(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const specsObj: Record<string, string> = {};
    pSpecs.forEach((s) => {
      if (s.key.trim() && s.value.trim()) specsObj[s.key.trim()] = s.value.trim();
    });
    const finalImages =
      pImages.length > 0
        ? pImages
        : pImageUrlInput.trim()
        ? [pImageUrlInput.trim()]
        : ['/images/cement.jpg'];

    const payload = {
      sku: pSku.trim() || `QB-${Date.now().toString().slice(-4)}`,
      category: pCategory,
      sellerId: pSeller || sellers[0]?.id || 'sel-bekobod',
      brand: pBrand.trim() || 'QurilishBozor',
      name: {
        uz: pNameUz.trim(),
        ru: pNameRu.trim() || pNameUz.trim(),
        en: pNameEn.trim() || pNameUz.trim(),
      },
      tagline: {
        uz: pTagUz.trim() || pNameUz.trim(),
        ru: pTagRu.trim() || pTagUz.trim() || pNameRu.trim() || pNameUz.trim(),
        en: pTagEn.trim() || pTagUz.trim() || pNameEn.trim() || pNameUz.trim(),
      },
      description: {
        uz: pDescUz.trim() || pNameUz.trim(),
        ru: pDescRu.trim() || pDescUz.trim() || pNameRu.trim() || pNameUz.trim(),
        en: pDescEn.trim() || pDescUz.trim() || pNameEn.trim() || pNameUz.trim(),
      },
      unit: {
        uz: pUnitUz.trim() || 'dona',
        ru: pUnitRu.trim() || pUnitUz.trim() || 'шт',
        en: pUnitEn.trim() || pUnitUz.trim() || 'pcs',
      },
      badge: pBadge.trim()
        ? { uz: pBadge.trim(), ru: pBadge.trim(), en: pBadge.trim() }
        : undefined,
      price: Math.max(0, Number(pPrice) || 0),
      oldPrice: pOldPrice ? Math.max(0, Number(pOldPrice) || 0) : undefined,
      images: finalImages,
      variants: pVariants.length > 0 ? pVariants : ['#1F1B16'],
      specs: specsObj,
      stock: Math.max(0, Number(pStock) || 0),
      isActive: pActive,
    };

    if (editingProdId) {
      updateProduct(editingProdId, payload);
    } else {
      addProduct(payload);
    }
    setShowProdForm(false);
    showToast(t.saved_ok);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const slug = cSlug.trim().toLowerCase().replace(/[^a-z0-9-_]/g, '-');
    if (!slug || !cUz.trim()) return;
    addCategory({
      slug,
      name: { uz: cUz.trim(), ru: cRu.trim() || cUz.trim(), en: cEn.trim() || cUz.trim() },
      description: { uz: '', ru: '', en: '' },
      icon: 'package',
      sortOrder: categories.length + 1,
      isActive: true,
    });
    setCSlug('');
    setCUz('');
    setCRu('');
    setCEn('');
    showToast(t.saved_ok);
  };

  const handleAddSeller = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) return;
    addSeller({
      name: sName.trim(),
      slug: sName.trim().toLowerCase().replace(/\s+/g, '-'),
      city: sCity.trim() || 'Toshkent',
      phone: sPhone.trim(),
      email: sEmail.trim(),
      commissionRate: Math.min(50, Math.max(0, Number(sComm) || 8)),
      verified: false,
      status: 'active',
    });
    setSName('');
    setSPhone('');
    setSEmail('');
    showToast(t.saved_ok);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      brandName: stBrand.trim() || 'QurilishBozor',
      hotlinePhone: stPhone.trim(),
      supportEmail: stEmail.trim(),
      address: stAddr.trim(),
      freeDeliveryThreshold: Math.max(0, Number(stThreshold) || 0),
      standardDeliveryFee: Math.max(0, Number(stFee) || 0),
      defaultCommissionRate: Math.min(50, Math.max(0, Number(stComm) || 8)),
      announcement: { uz: stAnnUz, ru: stAnnRu, en: stAnnEn },
      maintenanceMode: stMaint,
      bankAccount: {
        legalName: baLegal.trim(),
        bankName: baBank.trim(),
        accountNumber: baAccount.replace(/\s+/g, ''),
        mfo: baMfo.trim(),
        stir: baStir.trim(),
        oked: baOked.trim(),
        paymeMerchantId: baPayme.trim(),
        clickMerchantId: baClickId.trim(),
        clickServiceId: baClickSvc.trim(),
        uzumMerchantId: baUzum.trim(),
        mode: baMode,
      },
    });
    showToast(t.saved_ok);
  };

  const filteredOrders =
    orderFilter === 'all' ? orders : orders.filter((o) => o.status === orderFilter);
  const filteredProducts = products.filter((p) => {
    if (prodCatFilter !== 'all' && p.category !== prodCatFilter) return false;
    if (prodLowStockOnly && p.stock >= 15) return false;
    const q = prodSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.uz.toLowerCase().includes(q) ||
      p.name.ru.toLowerCase().includes(q) ||
      p.name.en.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.brand.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });
  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    return !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  const pendingOrdersCount = orders.filter((o) => o.status === 'new' || o.status === 'confirmed').length;
  const totalCommissions = payments.reduce((s, p) => s + p.commissionAmount, 0);

  const tabs: { key: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'overview', label: t.ad_overview, icon: LayoutDashboard },
    { key: 'products', label: t.ad_products, icon: Package },
    { key: 'discounts', label: t.ad_discounts, icon: BadgeCheck },
    { key: 'categories', label: t.ad_categories, icon: FolderKanban },
    { key: 'orders', label: t.ad_orders, icon: ShoppingBag },
    { key: 'users', label: t.ad_users, icon: Users },
    { key: 'sellers', label: t.ad_sellers, icon: Store },
    { key: 'payments', label: t.ad_payments, icon: CreditCard },
    { key: 'settings', label: t.ad_settings, icon: Settings },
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
      {/* Banner */}
      <div className="anim-fade-up flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-charcoal p-6 text-cream shadow-card sm:p-8">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-indigo-300 ring-1 ring-indigo-400/30">
            <Shield className="h-3.5 w-3.5" />
            {t.panel_admin}
          </span>
          <h1 className="font-display mt-3 text-2xl font-extrabold sm:text-3xl">
            {settings.brandName} — {t.panel_admin}
          </h1>
        </div>
        <button
          onClick={openNewProduct}
          className="flex items-center gap-2 rounded-full bg-primary-500 px-5 py-3 text-sm font-bold text-white hover:bg-primary-600"
        >
          <Plus className="h-4 w-4" />
          {t.ad_add_product}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 pb-2">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all ${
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
        <div className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: t.ad_products, val: products.length, sub: `${products.filter((p) => p.stock < 20).length} low stock`, action: undefined },
              { label: t.ad_orders, val: orders.length, sub: `${pendingOrdersCount} pending`, action: () => setTab('orders') },
              { label: t.ad_sellers, val: sellers.length, sub: `${sellers.filter((s) => s.verified).length} verified`, action: undefined },
              { label: t.ad_payments, val: formatUZS(totalCommissions, lang), sub: 'total commission', action: undefined },
            ].map((k, index) => {
              const content = (
                <>
                  <p className="text-xs font-bold uppercase tracking-wide text-ink/50">{k.label}</p>
                  <p className="font-display mt-2 text-2xl font-extrabold text-charcoal">{k.val}</p>
                  <p className="mt-1 text-xs font-medium text-primary-600">{k.sub}</p>
                </>
              );
              const className = `anim-fade-up rounded-3xl bg-white p-5 text-left shadow-card ring-1 ring-charcoal/5 transition-all duration-300 hover:z-10 hover:scale-105 hover:bg-primary-50/70 hover:shadow-[0_12px_28px_rgba(249,115,22,0.16)] hover:ring-primary-300/70 ${
                k.action ? 'cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary-400' : ''
              }`;
              return k.action ? (
                <button
                  key={k.label}
                  type="button"
                  onClick={k.action}
                  className={className}
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  {content}
                </button>
              ) : (
                <div
                  key={k.label}
                  className={className}
                  style={{ animationDelay: `${index * 70}ms` }}
                >
                  {content}
                </div>
              );
            })}
          </div>

          <div className="anim-fade-up overflow-x-auto rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5">
            <button
              type="button"
              onClick={() => setTab('orders')}
              className="group flex items-center gap-2 text-left"
            >
              <span className="font-display text-lg font-bold text-charcoal">{t.ad_orders}</span>
              <span className="text-primary-600 transition-transform group-hover:translate-x-1">→</span>
            </button>
            <table className="mt-4 w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                <tr>
                  <th className="py-2">#</th>
                  <th>{t.full_name}</th>
                  <th>{t.ad_products}</th>
                  <th>{t.region}</th>
                  <th>{t.total_label}</th>
                  <th>{t.status}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-mono text-xs font-bold">{o.orderNumber}</td>
                    <td className="font-semibold text-charcoal">{o.customerName}</td>
                    <td><OrderItemsPreview items={o.items} /></td>
                    <td className="text-ink/70">{o.region}</td>
                    <td className="font-bold">{formatUZS(o.total, lang)}</td>
                    <td>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${ORDER_STATUS_STYLES[o.status]}`}>
                        {statusLabel(o.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      {tab === 'products' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-charcoal">
              {t.ad_products} ({filteredProducts.length} / {products.length})
            </h2>
            <button
              onClick={openNewProduct}
              className="flex items-center gap-1.5 rounded-full bg-primary-500 px-4 py-2 text-xs font-bold text-white hover:bg-primary-600"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.add_new}
            </button>
          </div>

          {/* Search & filters bar */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-500" />
              <input
                value={prodSearch}
                onChange={(e) => setProdSearch(e.target.value)}
                placeholder={t.ad_search_products}
                className="w-full rounded-full bg-cream py-2.5 pl-10 pr-9 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
              {prodSearch && (
                <button
                  type="button"
                  onClick={() => setProdSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink/40 hover:bg-white hover:text-charcoal"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <select
              value={prodCatFilter}
              onChange={(e) => setProdCatFilter(e.target.value)}
              className="rounded-full bg-cream px-4 py-2.5 text-xs font-bold text-charcoal outline-none ring-1 ring-charcoal/10"
            >
              <option value="all">{t.cat_all}</option>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {pickLoc(c.name, lang)}
                </option>
              ))}
            </select>
            <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full bg-cream px-4 py-2.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10">
              <input
                type="checkbox"
                checked={prodLowStockOnly}
                onChange={(e) => setProdLowStockOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary-500"
              />
              {t.ad_low_stock}
            </label>
          </div>

          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="px-3 py-2">{t.ad_product_name}</th>
                <th className="px-3 py-2">{t.ad_category}</th>
                <th className="px-3 py-2">{t.ad_price}</th>
                <th className="px-3 py-2">{t.ad_stock}</th>
                <th className="px-3 py-2">{t.status}</th>
                <th className="px-3 py-2 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {filteredProducts.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-3">
                      <SmartImage src={p.images[0]} alt={pickLoc(p.name, lang)} className="h-11 w-11 shrink-0 rounded-xl object-cover" />
                      <div>
                        <p className="font-bold text-charcoal">{pickLoc(p.name, lang)}</p>
                        <p className="text-xs text-ink/50">{p.sku} · {p.brand}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 text-ink/70">{p.category}</td>
                  <td className="whitespace-nowrap px-3 font-bold text-charcoal">{formatUZS(p.price, lang)}</td>
                  <td className="whitespace-nowrap px-3">
                    <span className={`font-semibold ${p.stock < 15 ? 'text-red-600' : 'text-forest-700'}`}>
                      {p.stock} {pickLoc(p.unit, lang)}
                    </span>
                  </td>
                  <td className="px-3">
                    <button
                      onClick={() => updateProduct(p.id, { isActive: !p.isActive })}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        p.isActive ? 'bg-forest-100 text-forest-800' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {p.isActive ? t.active : t.suspended}
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-3 text-right">
                    <button
                      onClick={() => openEditProduct(p)}
                      className="mr-1 rounded-full p-2 text-ink/60 hover:bg-primary-50 hover:text-primary-600"
                      aria-label={t.edit}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => {
                        deleteProduct(p.id);
                        showToast(t.delete);
                      }}
                      className="rounded-full p-2 text-ink/40 hover:bg-red-50 hover:text-red-600"
                      aria-label={t.delete}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'discounts' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <div className="mb-4">
            <h2 className="font-display text-lg font-bold text-charcoal">{t.ad_discounts}</h2>
            <p className="mt-1 text-sm text-ink/60">{t.ad_discount_help}</p>
          </div>
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="px-3 py-2">{t.ad_product_name}</th>
                <th className="px-3 py-2">{t.ad_price}</th>
                <th className="px-3 py-2">{t.ad_old_price}</th>
                <th className="px-3 py-2 text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {products.map((product) => {
                const hasDiscount = product.oldPrice !== undefined && product.oldPrice > product.price;
                const oldPriceValue =
                  discountPrices[product.id] ?? (hasDiscount ? String(product.oldPrice) : '');
                return (
                  <tr key={product.id}>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-3">
                        <SmartImage
                          src={product.images[0]}
                          alt={pickLoc(product.name, lang)}
                          className="h-11 w-11 shrink-0 rounded-xl object-cover"
                        />
                        <div>
                          <p className="font-bold text-charcoal">{pickLoc(product.name, lang)}</p>
                          <p className="text-xs text-ink/50">{product.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 font-bold text-charcoal">
                      {formatUZS(product.price, lang)}
                    </td>
                    <td className="px-3">
                      <form
                        onSubmit={(e) => handleSaveDiscount(e, product)}
                        className="flex items-center gap-2"
                      >
                        <input
                          required
                          type="number"
                          min={product.price + 1}
                          step={1}
                          value={oldPriceValue}
                          onChange={(e) =>
                            setDiscountPrices((prev) => ({ ...prev, [product.id]: e.target.value }))
                          }
                          aria-label={`${t.ad_old_price}: ${pickLoc(product.name, lang)}`}
                          className="w-40 rounded-xl bg-cream px-3 py-2 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                        />
                        <button
                          type="submit"
                          className="rounded-full bg-primary-500 px-3 py-2 text-xs font-bold text-white hover:bg-primary-600"
                        >
                          {hasDiscount ? t.save : t.ad_discount_add}
                        </button>
                      </form>
                    </td>
                    <td className="whitespace-nowrap px-3 text-right">
                      {hasDiscount && (
                        <button
                          type="button"
                          onClick={() => {
                            updateProduct(product.id, { oldPrice: undefined });
                            setDiscountPrices((prev) => ({ ...prev, [product.id]: '' }));
                            showToast(t.saved_ok);
                          }}
                          className="rounded-full px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                        >
                          {t.ad_discount_remove}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleAddCategory}
            className="grid gap-3 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input required value={cSlug} onChange={(e) => setCSlug(e.target.value)} placeholder="slug (e.g. tiles)" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input required value={cUz} onChange={(e) => setCUz(e.target.value)} placeholder="Nomi (UZ)" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input value={cRu} onChange={(e) => setCRu(e.target.value)} placeholder="Название (RU)" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input value={cEn} onChange={(e) => setCEn(e.target.value)} placeholder="Name (EN)" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <button type="submit" className="rounded-full bg-primary-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-primary-600">
              {t.ad_add_category}
            </button>
          </form>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <div key={c.slug} className="flex items-center justify-between rounded-2xl bg-white p-4 shadow-card ring-1 ring-charcoal/5">
                <div>
                  <p className="font-display font-bold text-charcoal">{pickLoc(c.name, lang)}</p>
                  <p className="font-mono text-xs text-ink/50">{c.slug} · {products.filter((p) => p.category === c.slug).length} items</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => updateCategory(c.slug, { isActive: !c.isActive })}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${c.isActive ? 'bg-forest-100 text-forest-700' : 'bg-slate-200 text-slate-600'}`}
                  >
                    {c.isActive ? t.active : 'Off'}
                  </button>
                  <button
                    onClick={() => deleteCategory(c.slug)}
                    className="rounded-full p-2 text-ink/40 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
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
            <table className="w-full min-w-[1080px] text-left text-sm">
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
                    <td className="px-3 text-xs text-ink/70">{o.region}<br />{o.address}</td>
                    <td className="px-3 text-xs font-semibold">{pickLoc(PAYMENT_METHOD_LABELS[o.paymentMethod], lang)}</td>
                    <td className="whitespace-nowrap px-3 font-bold">{formatUZS(o.total, lang)}</td>
                    <td className="px-3">
                      <select
                        value={o.status}
                        onChange={(e) => {
                          updateOrderStatus(o.id, e.target.value as OrderStatus);
                          showToast(t.saved_ok);
                        }}
                        className="rounded-xl bg-cream px-3 py-1.5 text-xs font-bold text-charcoal outline-none ring-1 ring-charcoal/10"
                      >
                        {(['new', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as OrderStatus[]).map((st) => (
                          <option key={st} value={st}>
                            {statusLabel(st)}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="mt-6 rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <input
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder={t.search}
            className="mb-4 w-full max-w-sm rounded-full bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10"
          />
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
                <tr>
                  <th className="py-2">{t.full_name}</th>
                  <th>{t.email}</th>
                  <th>Role</th>
                  <th>{t.status}</th>
                  <th className="text-right">{t.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 font-semibold text-charcoal">{u.fullName}</td>
                    <td className="text-xs text-ink/70">{u.email}</td>
                    <td>
                      <span className="rounded-full bg-primary-100 px-2.5 py-0.5 text-xs font-bold uppercase text-primary-700">
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${u.status === 'active' ? 'bg-forest-100 text-forest-800' : 'bg-red-100 text-red-700'}`}>
                        {u.status === 'active' ? t.active : t.suspended}
                      </span>
                    </td>
                    <td className="text-right">
                      {u.role !== 'boss' && (
                        <button
                          onClick={() => updateUserStatus(u.id, u.status === 'active' ? 'suspended' : 'active')}
                          className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-charcoal ring-1 ring-charcoal/10 hover:bg-primary-50"
                        >
                          {u.status === 'active' ? t.suspended : t.active}
                        </button>
                      )}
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
        <div className="mt-6 space-y-6">
          <form onSubmit={handleAddSeller} className="grid gap-3 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:grid-cols-2 lg:grid-cols-6">
            <input required value={sName} onChange={(e) => setSName(e.target.value)} placeholder="Seller name" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input value={sCity} onChange={(e) => setSCity(e.target.value)} placeholder="City" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input value={sPhone} onChange={(e) => setSPhone(e.target.value)} placeholder={t.phone} className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input value={sEmail} onChange={(e) => setSEmail(e.target.value)} placeholder={t.email} className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <input type="number" min={0} max={50} step="0.5" value={sComm} onChange={(e) => setSComm(e.target.value)} placeholder="Comm %" className="rounded-xl bg-cream px-3 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            <button type="submit" className="rounded-full bg-primary-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-primary-600">
              {t.ad_add_seller}
            </button>
          </form>

          <div className="grid gap-4 md:grid-cols-2">
            {sellers.map((s) => (
              <div key={s.id} className="rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-1.5 font-display text-lg font-bold text-charcoal">
                      {s.name}
                      {s.verified && <BadgeCheck className="h-4.5 w-4.5 text-forest-600" />}
                    </p>
                    <p className="text-xs text-ink/60">{s.city} · {s.phone} · {s.email}</p>
                  </div>
                  <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-700">
                    {s.commissionRate}%
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => updateSeller(s.id, { verified: !s.verified })}
                    className="rounded-full bg-forest-50 px-3 py-1.5 text-xs font-bold text-forest-700 hover:bg-forest-100"
                  >
                    {s.verified ? 'Verified ✓' : t.ad_verify}
                  </button>
                  <button
                    onClick={() => updateSeller(s.id, { status: s.status === 'active' ? 'suspended' : 'active' })}
                    className="rounded-full bg-cream px-3 py-1.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10"
                  >
                    {s.status === 'active' ? t.active : t.suspended}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PAYMENTS & COMMISSIONS */}
      {tab === 'payments' && (
        <div className="mt-6 overflow-x-auto rounded-3xl bg-white p-5 shadow-card ring-1 ring-charcoal/5">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-charcoal/10 text-xs uppercase text-ink/50">
              <tr>
                <th className="py-2">Ref</th>
                <th>Order</th>
                <th>{t.ad_sellers}</th>
                <th>{t.total_label}</th>
                <th>{t.ad_commission}</th>
                <th>{t.status}</th>
                <th className="text-right">{t.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {payments.map((p) => {
                const seller = sellers.find((s) => s.id === p.sellerId);
                return (
                  <tr key={p.id}>
                    <td className="py-3 font-mono text-xs">{p.reference}</td>
                    <td className="font-mono text-xs font-bold">{p.orderNumber}</td>
                    <td className="text-xs font-semibold">{seller?.name || p.sellerId}</td>
                    <td className="font-bold">{formatUZS(p.amount, lang)}</td>
                    <td className="font-bold text-forest-700">{formatUZS(p.commissionAmount, lang)}</td>
                    <td>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${PAYMENT_STATUS_STYLES[p.status]}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="text-right">
                      <select
                        value={p.status}
                        onChange={(e) => {
                          updatePaymentStatus(p.id, e.target.value as PaymentStatus);
                          showToast(t.saved_ok);
                        }}
                        className="rounded-xl bg-cream px-2.5 py-1 text-xs font-bold outline-none ring-1 ring-charcoal/10"
                      >
                        <option value="pending">pending</option>
                        <option value="paid">paid</option>
                        <option value="settled">settled</option>
                        <option value="refunded">refunded</option>
                        <option value="failed">failed</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && (
        <form
          onSubmit={handleSaveSettings}
          className="mt-6 max-w-3xl space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:p-8"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">Brand</label>
              <input value={stBrand} onChange={(e) => setStBrand(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.phone}</label>
              <input value={stPhone} onChange={(e) => setStPhone(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.email}</label>
              <input value={stEmail} onChange={(e) => setStEmail(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.address}</label>
              <input value={stAddr} onChange={(e) => setStAddr(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.ad_free_threshold}</label>
              <input type="number" value={stThreshold} onChange={(e) => setStThreshold(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.ad_delivery_fee}</label>
              <input type="number" value={stFee} onChange={(e) => setStFee(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">{t.ad_default_comm}</label>
              <input type="number" step="0.5" value={stComm} onChange={(e) => setStComm(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase text-ink/60">{t.ad_announcement} (UZ)</label>
            <input value={stAnnUz} onChange={(e) => setStAnnUz(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">{t.ad_announcement} (RU)</label>
            <input value={stAnnRu} onChange={(e) => setStAnnRu(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
          </div>
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">{t.ad_announcement} (EN)</label>
            <input value={stAnnEn} onChange={(e) => setStAnnEn(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-2.5 text-sm outline-none ring-1 ring-charcoal/10" />
          </div>

          <label className="flex items-center gap-2.5 text-sm font-semibold text-charcoal">
            <input type="checkbox" checked={stMaint} onChange={(e) => setStMaint(e.target.checked)} className="h-4 w-4 accent-primary-500" />
            {t.ad_maintenance}
          </label>

          {/* Single Merchant Bank Account & Payment Gateways */}
          <div className="space-y-4 rounded-2xl border border-primary-200 bg-primary-50/40 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display flex items-center gap-2 text-base font-bold text-charcoal">
                  <CreditCard className="h-4.5 w-4.5 text-primary-600" />
                  Yagona Bank Hisob Raqami (Single Settlement)
                </h3>
                <p className="text-xs text-ink/60">
                  Payme, Click, Uzum va B2B to‘lovlari bitta rasmiy H/r ga tushadi. Maxfiy kalitlar frontendga kiritilmaydi!
                </p>
              </div>
              <select
                value={baMode}
                onChange={(e) => setBaMode(e.target.value as 'test' | 'live')}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold ring-1 ${
                  baMode === 'live'
                    ? 'bg-forest-100 text-forest-800 ring-forest-300'
                    : 'bg-amber-100 text-amber-800 ring-amber-300'
                }`}
              >
                <option value="test">TEST mode</option>
                <option value="live">LIVE mode</option>
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Yuridik nomi (MChJ / YaTT)</label>
                <input value={baLegal} onChange={(e) => setBaLegal(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Bank nomi</label>
                <input value={baBank} onChange={(e) => setBaBank(e.target.value)} className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 text-sm ring-1 ring-charcoal/10" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[11px] font-bold uppercase text-ink/60">Hisob raqami (H/r — 20 raqam)</label>
                <input value={baAccount} onChange={(e) => setBaAccount(e.target.value.replace(/\D/g, '').slice(0, 20))} maxLength={20} placeholder="20208000900000001234" className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">MFO (5 raqam)</label>
                <input value={baMfo} onChange={(e) => setBaMfo(e.target.value.replace(/\D/g, '').slice(0, 5))} maxLength={5} className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">STIR / INN (9 raqam)</label>
                <input value={baStir} onChange={(e) => setBaStir(e.target.value.replace(/\D/g, '').slice(0, 9))} maxLength={9} className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">OKED (5 raqam)</label>
                <input value={baOked} onChange={(e) => setBaOked(e.target.value.replace(/\D/g, '').slice(0, 5))} maxLength={5} className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Payme Merchant ID (public)</label>
                <input value={baPayme} onChange={(e) => setBaPayme(e.target.value)} placeholder="5f8c..." className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Click Merchant ID (public)</label>
                <input value={baClickId} onChange={(e) => setBaClickId(e.target.value)} placeholder="12345" className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Click Service ID (public)</label>
                <input value={baClickSvc} onChange={(e) => setBaClickSvc(e.target.value)} placeholder="23456" className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
              <div>
                <label className="text-[11px] font-bold uppercase text-ink/60">Uzum Merchant ID (public)</label>
                <input value={baUzum} onChange={(e) => setBaUzum(e.target.value)} placeholder="uzum-merchant-id" className="mt-1 w-full rounded-xl bg-white px-3.5 py-2 font-mono text-sm ring-1 ring-charcoal/10" />
              </div>
            </div>
          </div>

          <button type="submit" className="rounded-full bg-primary-500 px-8 py-3 text-sm font-bold text-white hover:bg-primary-600">
            {t.save}
          </button>
        </form>
      )}

      {/* PRODUCT MODAL (Full Creator + In-Page Live Camera Capture) */}
      {showProdForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/65 p-3 backdrop-blur-sm sm:p-5">
          <form
            onSubmit={handleSaveProduct}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-4">
              <h2 className="font-display text-xl font-extrabold text-charcoal">
                {editingProdId ? t.ad_edit_product : t.ad_add_product}
              </h2>
              <button
                type="button"
                onClick={() => setShowProdForm(false)}
                className="rounded-full p-2 hover:bg-cream"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* IMAGES SECTION — Direct In-Page Camera Capture + File Upload + URL */}
            <div className="mt-5 rounded-2xl bg-cream/70 p-4 ring-1 ring-charcoal/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-charcoal">
                    {t.ad_images} ({pImages.length})
                  </p>
                  <p className="text-[11px] text-ink/60">{t.cam_no_save_note}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-full bg-charcoal px-4 py-2 text-xs font-bold text-cream transition-all hover:bg-ink"
                  >
                    <Upload className="h-4 w-4" />
                    {t.ad_upload_file}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      handleFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setCameraOpen(true)}
                    className="flex items-center gap-2 rounded-full bg-primary-500 px-4 py-2 text-xs font-bold text-white shadow-card transition-all hover:bg-primary-600"
                  >
                    <Camera className="h-4 w-4" />
                    {t.cam_open}
                  </button>
                </div>
              </div>

              {/* URL input fallback */}
              <div className="mt-3 flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <input
                    value={pImageUrlInput}
                    onChange={(e) => setPImageUrlInput(e.target.value)}
                    placeholder="https://... (image URL)"
                    className="w-full rounded-xl bg-white py-2 pl-9 pr-3 text-xs outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const url = pImageUrlInput.trim();
                    if (!url) return;
                    setPImages((prev) => [...prev, url]);
                    setPImageUrlInput('');
                  }}
                  className="shrink-0 rounded-xl bg-charcoal px-4 py-2 text-xs font-bold text-cream hover:bg-primary-600"
                >
                  {t.add_new}
                </button>
              </div>

              {/* Image Thumbnails */}
              {pImages.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-3">
                  {pImages.map((img, idx) => (
                    <div
                      key={`${idx}-${img.slice(0, 24)}`}
                      className={`group relative h-20 w-24 overflow-hidden rounded-xl ring-2 ${
                        idx === 0 ? 'ring-primary-500' : 'ring-charcoal/10'
                      }`}
                    >
                      <img src={img} alt="" className="h-full w-full object-cover" />
                      {idx === 0 ? (
                        <span className="absolute bottom-1 left-1 rounded-full bg-primary-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          {t.ad_cover}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setPImages((prev) => [prev[idx], ...prev.filter((_, i) => i !== idx)])
                          }
                          title={t.ad_cover}
                          className="absolute bottom-1 left-1 rounded-full bg-charcoal/80 p-1 text-white hover:bg-primary-500"
                        >
                          <Star className="h-2.5 w-2.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setPImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute right-1 top-1 rounded-full bg-red-600 p-1 text-white"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Multilingual Names */}
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              <input required value={pNameUz} onChange={(e) => setPNameUz(e.target.value)} placeholder="Nomi (UZ) *" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pNameRu} onChange={(e) => setPNameRu(e.target.value)} placeholder="Название (RU)" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pNameEn} onChange={(e) => setPNameEn(e.target.value)} placeholder="Name (EN)" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
            </div>

            {/* Core metadata */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select value={pCategory} onChange={(e) => setPCategory(e.target.value)} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10">
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>{pickLoc(c.name, lang)}</option>
                ))}
              </select>
              <select value={pSeller} onChange={(e) => setPSeller(e.target.value)} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10">
                {sellers.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
              <input value={pBrand} onChange={(e) => setPBrand(e.target.value)} placeholder={t.ad_brand} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pSku} onChange={(e) => setPSku(e.target.value)} placeholder="SKU" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
            </div>

            {/* Pricing & Stock */}
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input required type="number" min={0} value={pPrice} onChange={(e) => setPPrice(e.target.value)} placeholder={t.ad_price} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input type="number" min={0} value={pOldPrice} onChange={(e) => setPOldPrice(e.target.value)} placeholder={t.ad_old_price} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input required type="number" min={0} value={pStock} onChange={(e) => setPStock(e.target.value)} placeholder={t.ad_stock} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pBadge} onChange={(e) => setPBadge(e.target.value)} placeholder={t.ad_badge} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
            </div>

            {/* Units (UZ / RU / EN) */}
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input value={pUnitUz} onChange={(e) => setPUnitUz(e.target.value)} placeholder="Birlik (UZ: qop, dona)" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pUnitRu} onChange={(e) => setPUnitRu(e.target.value)} placeholder="Ед. изм. (RU: мешок, шт)" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pUnitEn} onChange={(e) => setPUnitEn(e.target.value)} placeholder="Unit (EN: bag, pcs)" className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
            </div>

            {/* Taglines & Descriptions */}
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <input value={pTagUz} onChange={(e) => setPTagUz(e.target.value)} placeholder={`${t.ad_tagline} (UZ)`} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pTagRu} onChange={(e) => setPTagRu(e.target.value)} placeholder={`${t.ad_tagline} (RU)`} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
              <input value={pTagEn} onChange={(e) => setPTagEn(e.target.value)} placeholder={`${t.ad_tagline} (EN)`} className="rounded-xl bg-cream px-3 py-2.5 text-sm ring-1 ring-charcoal/10" />
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <textarea rows={2} value={pDescUz} onChange={(e) => setPDescUz(e.target.value)} placeholder={`${t.ad_desc} (UZ)`} className="rounded-xl bg-cream px-3 py-2 text-sm ring-1 ring-charcoal/10" />
              <textarea rows={2} value={pDescRu} onChange={(e) => setPDescRu(e.target.value)} placeholder={`${t.ad_desc} (RU)`} className="rounded-xl bg-cream px-3 py-2 text-sm ring-1 ring-charcoal/10" />
              <textarea rows={2} value={pDescEn} onChange={(e) => setPDescEn(e.target.value)} placeholder={`${t.ad_desc} (EN)`} className="rounded-xl bg-cream px-3 py-2 text-sm ring-1 ring-charcoal/10" />
            </div>

            {/* Dynamic Tech Specs */}
            <div className="mt-4 rounded-2xl bg-cream/60 p-4 ring-1 ring-charcoal/10">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wide text-charcoal">{t.ad_specs}</p>
                <button
                  type="button"
                  onClick={() => setPSpecs((prev) => [...prev, { key: '', value: '' }])}
                  className="rounded-full bg-white px-3 py-1 text-xs font-bold text-primary-600 ring-1 ring-primary-200 hover:bg-primary-50"
                >
                  + {t.ad_add_spec}
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {pSpecs.map((spec, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      value={spec.key}
                      onChange={(e) =>
                        setPSpecs((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, key: e.target.value } : s))
                        )
                      }
                      placeholder={t.ad_spec_key}
                      className="flex-1 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-charcoal/10"
                    />
                    <input
                      value={spec.value}
                      onChange={(e) =>
                        setPSpecs((prev) =>
                          prev.map((s, i) => (i === idx ? { ...s, value: e.target.value } : s))
                        )
                      }
                      placeholder={t.ad_spec_val}
                      className="flex-1 rounded-xl bg-white px-3 py-2 text-xs ring-1 ring-charcoal/10"
                    />
                    <button
                      type="button"
                      onClick={() => setPSpecs((prev) => prev.filter((_, i) => i !== idx))}
                      className="rounded-xl bg-red-50 px-2.5 text-red-600 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Variants + Active */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase text-ink/60">{t.ad_variants}:</span>
                {pVariants.map((c, idx) => (
                  <button
                    key={`${c}-${idx}`}
                    type="button"
                    onClick={() => setPVariants((prev) => prev.filter((_, i) => i !== idx))}
                    className="h-7 w-7 rounded-full ring-2 ring-white shadow-sm"
                    style={{ backgroundColor: c }}
                    title="Click to remove"
                  />
                ))}
                <input
                  type="color"
                  value={pColorInput}
                  onChange={(e) => setPColorInput(e.target.value)}
                  className="h-7 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!pVariants.includes(pColorInput)) {
                      setPVariants((prev) => [...prev, pColorInput]);
                    }
                  }}
                  className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-bold text-charcoal ring-1 ring-charcoal/10"
                >
                  + Color
                </button>
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-charcoal">
                <input
                  type="checkbox"
                  checked={pActive}
                  onChange={(e) => setPActive(e.target.checked)}
                  className="h-4 w-4 accent-primary-500"
                />
                {t.active}
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-2 border-t border-charcoal/10 pt-4">
              <button
                type="button"
                onClick={() => setShowProdForm(false)}
                className="rounded-full bg-cream px-5 py-2.5 text-sm font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="rounded-full bg-primary-500 px-7 py-2.5 text-sm font-bold text-white hover:bg-primary-600"
              >
                {t.save}
              </button>
            </div>
          </form>

          {/* In-page live camera capture modal */}
          <CameraCaptureModal
            open={cameraOpen}
            onClose={() => setCameraOpen(false)}
            onCapture={(dataUrl) => {
              setPImages((prev) => [dataUrl, ...prev]);
              showToast('📸 ' + t.saved_ok);
            }}
          />
        </div>
      )}
    </div>
  );
}
