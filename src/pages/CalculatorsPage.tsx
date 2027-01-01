import { Calculator, Grid3X3, Home, Layers, Paintbrush, ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { formatUZS, pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import { ProductQuickViewModal, type QuickViewProduct } from '@/components/ui/ProductQuickViewModal';
import { SmartImage } from '@/components/ui/SmartImage';
import { AnimatedDropdown, type DropdownOption } from '@/components/ui/AnimatedDropdown';
import type { Product } from '@/types/marketplace';

type CalcType = 'brick' | 'concrete' | 'paint' | 'roofing' | 'tile';
type ConcreteGrade = 'M15' | 'M20' | 'M25';

const CONCRETE_MIXES: Record<ConcreteGrade, { cement: number; sand: number; gravel: number }> = {
  M15: { cement: 1, sand: 2, gravel: 4 },
  M20: { cement: 1, sand: 1.5, gravel: 3 },
  M25: { cement: 1, sand: 1, gravel: 2 },
};
const CONCRETE_DRY_VOLUME_FACTOR = 1.54;
const CEMENT_BULK_DENSITY_KG_M3 = 1440;
const CEMENT_BAG_WEIGHT_KG = 50;

interface ConcreteMaterialLine {
  key: string;
  label: string;
  amount: number;
  unitLabel: string;
  product?: Product;
}

function roundUpToHundredth(value: number): number {
  return Math.ceil((value - Number.EPSILON) * 100) / 100;
}

export function CalculatorsPage() {
  const { lang, t } = useLang();
  const { products, addToCart, showToast } = useMarketplace();
  const [tab, setTab] = useState<CalcType>('concrete');

  // Shared inputs
  const [length, setLength] = useState('10');
  const [width, setWidth] = useState('8');
  const [height, setHeight] = useState('0.1');
  const [wallHeight, setWallHeight] = useState('3');
  const [coats, setCoats] = useState('2');
  const [concreteGrade, setConcreteGrade] = useState<ConcreteGrade>('M20');
  const [wastePercent, setWastePercent] = useState('5');
  const [waterCementRatio, setWaterCementRatio] = useState('0.5');
  const [cementProductId, setCementProductId] = useState('');
  const [quickView, setQuickView] = useState<QuickViewProduct | null>(null);

  const L = Math.max(0.1, Number(length) || 0);
  const W = Math.max(0.1, Number(width) || 0);
  const H = Math.max(0.05, Number(tab === 'brick' ? wallHeight : height) || 0);
  const area = L * W;
  const volume = L * W * H;

  const findProd = (cat: string) => products.find((p) => p.category === cat && p.isActive);
  const text = (uz: string, ru: string, en: string) => (lang === 'ru' ? ru : lang === 'en' ? en : uz);
  const activeCementProducts = products.filter((product) => product.category === 'cement' && product.isActive);
  const cementProduct =
    activeCementProducts.find((product) => product.id === cementProductId) ?? activeCementProducts[0];
  const sandProduct = findProd('sand');
  const gravelProduct = findProd('gravel');
  const roofingProduct = findProd('roofing');
  const sheetWidthSpec = roofingProduct?.specs['Kenglik']?.match(/[\d.,]+/)?.[0];
  const sheetGrossWidthMm = Number(sheetWidthSpec?.replace(',', '.')) || 1050;
  const sheetGrossWidthM = sheetGrossWidthMm / 1000;
  const sheetWorkingWidthM = Math.max(0.1, sheetGrossWidthM - 0.05);
  const roofSheetCount = Math.ceil(L / sheetWorkingWidthM);
  const roofCoveredArea = roofSheetCount * sheetWorkingWidthM * W;
  const roofOrderArea = roundUpToHundredth(roofSheetCount * sheetGrossWidthM * W);

  const waste = Math.min(15, Math.max(0, Number(wastePercent) || 0));
  const concreteVolume = volume * (1 + waste / 100);
  const dryMaterialVolume = concreteVolume * CONCRETE_DRY_VOLUME_FACTOR;
  const ratio = CONCRETE_MIXES[concreteGrade];
  const totalParts = ratio.cement + ratio.sand + ratio.gravel;
  const cementKg = (dryMaterialVolume * ratio.cement / totalParts) * CEMENT_BULK_DENSITY_KG_M3;
  const cementBags = Math.ceil(cementKg / CEMENT_BAG_WEIGHT_KG);
  const sandAmount = roundUpToHundredth((dryMaterialVolume * ratio.sand) / totalParts);
  const gravelAmount = roundUpToHundredth((dryMaterialVolume * ratio.gravel) / totalParts);
  const waterLiters = Math.ceil(cementKg * Number(waterCementRatio));
  const quantityFormatter = new Intl.NumberFormat(lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-US' : 'uz-UZ', {
    maximumFractionDigits: 2,
  });
  const concreteMaterials: ConcreteMaterialLine[] = [
    {
      key: 'cement',
      label: text('Sement', 'Цемент', 'Cement'),
      amount: cementBags,
      unitLabel: text('qop', 'меш.', 'bags'),
      product: cementProduct,
    },
    {
      key: 'sand',
      label: text('Qum', 'Песок', 'Sand'),
      amount: sandAmount,
      unitLabel: 'm³',
      product: sandProduct,
    },
    {
      key: 'gravel',
      label: text('Shag‘al (sheben)', 'Щебень', 'Crushed stone'),
      amount: gravelAmount,
      unitLabel: 'm³',
      product: gravelProduct,
    },
  ];
  const concreteEstimatedTotal = concreteMaterials.reduce(
    (total, line) => total + (line.product?.price ?? 0) * line.amount,
    0
  );
  const concreteProductsAvailable = concreteMaterials.every((line) => Boolean(line.product));
  const concreteStockSufficient = concreteMaterials.every(
    (line) => line.product && line.product.stock >= line.amount
  );
  const concreteMixOptions: DropdownOption<ConcreteGrade>[] = [
    { value: 'M15', label: 'M15 · 1:2:4' },
    { value: 'M20', label: 'M20 · 1:1.5:3' },
    { value: 'M25', label: 'M25 · 1:1:2' },
  ];

  let title = '';
  let resultQty = 0;
  let resultUnit = '';
  let secondaryNote = '';
  let matchedProd: Product | undefined;

  if (tab === 'brick') {
    title = lang === 'ru' ? 'Калькулятор кирпича' : lang === 'en' ? 'Brick Quantity Calculator' : 'G‘isht kalkulyatori';
    const wallArea = L * H;
    resultQty = Math.ceil(wallArea * 51 * 1.07); // single brick wall ~51 bricks/m² + 7% waste
    resultUnit = lang === 'ru' ? 'шт' : lang === 'en' ? 'pcs' : 'dona';
    secondaryNote = `${wallArea.toFixed(2)} m² (1-qator) + 7%`;
    matchedProd = findProd('bricks');
  } else if (tab === 'concrete') {
    title = text('Beton quyish kalkulyatori', 'Калькулятор заливки бетона', 'Concrete pour calculator');
    resultQty = concreteVolume;
    resultUnit = 'm³';
    secondaryNote = text(
      `${quantityFormatter.format(volume)} m³ sof hajm + ${waste}% zaxira`,
      `${quantityFormatter.format(volume)} м³ чистый объем + запас ${waste}%`,
      `${quantityFormatter.format(volume)} m³ net volume + ${waste}% allowance`
    );
    matchedProd = findProd('sand');
  } else if (tab === 'paint') {
    title = lang === 'ru' ? 'Калькулятор краски (10 л)' : lang === 'en' ? 'Paint Coverage Calculator (10 L)' : 'Bo‘yoq kalkulyatori (10 L)';
    const nCoats = Math.max(1, Number(coats) || 2);
    const liters = Math.ceil((area * nCoats) / 8); // 8 m²/L coverage
    resultQty = Math.max(1, Math.ceil(liters / 10));
    resultUnit = lang === 'ru' ? 'вёдер (10 л)' : lang === 'en' ? 'buckets (10 L)' : 'chelak (10 L)';
    secondaryNote = `${area.toFixed(1)} m² × ${nCoats} qatlam ≈ ${liters} L`;
    matchedProd = findProd('paint');
  } else if (tab === 'roofing') {
    title = lang === 'ru' ? 'Калькулятор кровли (профнастил)' : lang === 'en' ? 'Roofing Calculator (C-21)' : 'Tom yopish kalkulyatori (Profnastil)';
    resultQty = roofSheetCount;
    resultUnit = text('ta list', 'листов', 'sheets');
    secondaryNote = text(
      `${roofSheetCount} ta list × ${quantityFormatter.format(W)} m · foydali qoplama ${quantityFormatter.format(roofCoveredArea)} m² · xarid ${quantityFormatter.format(roofOrderArea)} m² (${sheetGrossWidthMm} mm / ${quantityFormatter.format(sheetWorkingWidthM * 1000)} mm foydali eni)`,
      `${roofSheetCount} листов × ${quantityFormatter.format(W)} м · покрытие ${quantityFormatter.format(roofCoveredArea)} м² · к покупке ${quantityFormatter.format(roofOrderArea)} м² (ширина ${sheetGrossWidthMm} мм / рабочая ${quantityFormatter.format(sheetWorkingWidthM * 1000)} мм)`,
      `${roofSheetCount} sheets × ${quantityFormatter.format(W)} m · covers ${quantityFormatter.format(roofCoveredArea)} m² · order ${quantityFormatter.format(roofOrderArea)} m² (${sheetGrossWidthMm} mm / ${quantityFormatter.format(sheetWorkingWidthM * 1000)} mm effective width)`
    );
    matchedProd = roofingProduct;
  } else {
    title = lang === 'ru' ? 'Калькулятор плитки / изоляции' : lang === 'en' ? 'Tile & Insulation Calculator' : 'Plitka / Izolyatsiya kalkulyatori';
    resultQty = Math.ceil((area * 1.1) / 5.76);
    resultUnit = lang === 'ru' ? 'упак' : lang === 'en' ? 'packs' : 'pachka';
    secondaryNote = `${area.toFixed(1)} m² + 10% zaxira`;
    matchedProd = findProd('insulation');
  }

  const cartQuantity = tab === 'roofing' ? roofOrderArea : resultQty;
  const estimatedTotal = tab === 'concrete'
    ? concreteEstimatedTotal
    : matchedProd
      ? cartQuantity * matchedProd.price
      : 0;
  const concretePurchases = concreteMaterials.flatMap((line) =>
    line.product ? [{ product: line.product, amount: line.amount }] : []
  );
  const addConcreteMaterials = () => {
    if (!concreteProductsAvailable) {
      showToast(text('Sement, qum yoki shag‘al mahsuloti do‘konda yo‘q.', 'В магазине нет цемента, песка или щебня.', 'Cement, sand, or gravel is unavailable in the catalog.'));
      return;
    }
    if (!concreteStockSufficient) {
      showToast(text('Omborda hisoblangan miqdor yetarli emas.', 'На складе недостаточно рассчитанного количества.', 'There is not enough stock for the calculated quantities.'));
      return;
    }
    concretePurchases.forEach(({ product, amount }) => addToCart(product.id, amount));
    showToast(text('Barcha beton materiallari savatga qo‘shildi.', 'Все материалы для бетона добавлены в корзину.', 'All concrete materials were added to the cart.'));
  };

  const tabs: { key: CalcType; label: string; icon: typeof Calculator }[] = [
    { key: 'concrete', label: text('Beton quyish', 'Бетон', 'Concrete'), icon: Calculator },
    { key: 'brick', label: lang === 'ru' ? 'Кирпич' : lang === 'en' ? 'Bricks' : 'G‘isht', icon: Grid3X3 },
    { key: 'paint', label: lang === 'ru' ? 'Краска' : lang === 'en' ? 'Paint' : 'Bo‘yoq', icon: Paintbrush },
    { key: 'roofing', label: lang === 'ru' ? 'Кровля' : lang === 'en' ? 'Roofing' : 'Tom yopish', icon: Home },
    { key: 'tile', label: lang === 'ru' ? 'Изоляция' : lang === 'en' ? 'Insulation' : 'Izolyatsiya', icon: Layers },
  ];

  return (
    <>
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-6">
      <div className="anim-fade-up rounded-3xl bg-charcoal p-7 text-cream shadow-card sm:p-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-primary-500/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-primary-300">
          <Calculator className="h-3.5 w-3.5" />
          Qurilish Bozor
        </span>
        <h1 className="font-display mt-3 text-2xl font-extrabold sm:text-4xl">
          {lang === 'ru' ? 'Строительные калькуляторы' : lang === 'en' ? 'Construction Material Calculators' : 'Qurilish materiallari kalkulyatori'}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-cream/70">
          {lang === 'ru'
            ? 'Рассчитайте примерный расход материалов и добавьте товары прямо в корзину.'
            : lang === 'en'
            ? 'Estimate material quantities and UZS costs, then add products straight to your cart.'
            : 'Kerakli material miqdori va taxminiy narxini hisoblang hamda savatga qo‘shing.'}
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2 pb-2">
        {tabs.map((tb) => {
          const Icon = tb.icon;
          const active = tab === tb.key;
          return (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold transition-all duration-200 hover:scale-105 ${
                active
                  ? 'scale-105 bg-primary-500 text-white shadow-card'
                  : 'bg-white text-ink ring-1 ring-charcoal/10 hover:text-primary-600 hover:shadow-card'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tb.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div key={`inputs-${tab}`} className="anim-fade-up space-y-4 rounded-3xl bg-white p-6 shadow-card ring-1 ring-charcoal/5 sm:p-8">
          <h2 className="font-display text-lg font-bold text-charcoal">{title}</h2>
          <div>
            <label className="text-xs font-bold uppercase text-ink/60">
              {tab === 'roofing'
                ? text('Korniş bo‘ylab umumiy uzunlik (m)', 'Общая длина карниза (м)', 'Total eaves length (m)')
                : lang === 'ru' ? 'Длина (м)' : lang === 'en' ? 'Length (m)' : 'Uzunlik (m)'}
            </label>
            <input type="number" step="0.1" min="0.1" value={length} onChange={(e) => setLength(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm font-bold ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400" />
          </div>
          {tab !== 'brick' && (
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">
                {tab === 'roofing'
                  ? text('Tom qiyaligi / bitta list uzunligi (m)', 'Длина ската / одного листа (м)', 'Roof slope / single sheet length (m)')
                  : lang === 'ru' ? 'Ширина (м)' : lang === 'en' ? 'Width (m)' : 'Kenglik (m)'}
              </label>
              <input type="number" step="0.1" min="0.1" value={width} onChange={(e) => setWidth(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm font-bold ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400" />
            </div>
          )}
          {tab === 'roofing' && (
            <p className="rounded-2xl bg-primary-50 px-4 py-3 text-xs leading-relaxed text-ink/70">
              {text(
                `C-21 list eni ${sheetGrossWidthMm} mm, foydali eni ${quantityFormatter.format(sheetWorkingWidthM * 1000)} mm deb olindi. Ikki qiyalik bo‘lsa, korniş bo‘ylab ikkala tomon uzunligini qo‘shib kiriting.`,
                `Ширина листа C-21 — ${sheetGrossWidthMm} мм, рабочая — ${quantityFormatter.format(sheetWorkingWidthM * 1000)} мм. Для двух скатов сложите длины обоих карнизов.`,
                `C-21 sheet width is ${sheetGrossWidthMm} mm, with ${quantityFormatter.format(sheetWorkingWidthM * 1000)} mm working coverage. For two roof slopes, enter the combined eaves length.`
              )}
            </p>
          )}
          {(tab === 'concrete' || tab === 'brick') && (
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">
                {tab === 'brick'
                  ? lang === 'ru' ? 'Высота стены (м)' : lang === 'en' ? 'Wall height (m)' : 'Devor balandligi (m)'
                  : text('Quyish qalinligi (m)', 'Толщина заливки (м)', 'Pour thickness (m)')}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.05"
                value={tab === 'brick' ? wallHeight : height}
                onChange={(event) =>
                  tab === 'brick' ? setWallHeight(event.target.value) : setHeight(event.target.value)
                }
                className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm font-bold ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
            </div>
          )}
          {tab === 'concrete' && (
            <>
              <div>
                <label className="text-xs font-bold uppercase text-ink/60">
                  {text('Beton retsepti (nominal)', 'Состав бетона (номинальный)', 'Nominal concrete mix')}
                </label>
                <AnimatedDropdown
                  value={concreteGrade}
                  options={concreteMixOptions}
                  onChange={setConcreteGrade}
                  ariaLabel={text('Beton retsepti', 'Состав бетона', 'Concrete mix')}
                  className="mt-1"
                />
              </div>
              {activeCementProducts.length > 1 && (
                <div>
                  <label className="text-xs font-bold uppercase text-ink/60">
                    {text('Sement turi', 'Марка цемента', 'Cement product')}
                  </label>
                  <AnimatedDropdown
                    value={cementProduct?.id ?? ''}
                    options={activeCementProducts.map((product) => ({
                      value: product.id,
                      label: pickLoc(product.name, lang),
                    }))}
                    onChange={setCementProductId}
                    ariaLabel={text('Sement turi', 'Марка цемента', 'Cement product')}
                    className="mt-1"
                  />
                </div>
              )}
              {tab === 'concrete' && (
                <div>
                  <label className="text-xs font-bold uppercase text-ink/60">
                    {text('Suv/sement nisbati', 'Водо-цементное отношение', 'Water/cement ratio')}
                  </label>
                  <AnimatedDropdown
                    value={waterCementRatio}
                    options={[
                      { value: '0.45', label: '0.45' },
                      { value: '0.5', label: '0.50' },
                      { value: '0.55', label: '0.55' },
                    ]}
                    onChange={setWaterCementRatio}
                    ariaLabel={text('Suv/sement nisbati', 'Водо-цементное отношение', 'Water/cement ratio')}
                    className="mt-1"
                  />
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold uppercase text-ink/60">
                    {text('Zaxira (%)', 'Запас (%)', 'Waste allowance (%)')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="15"
                    step="1"
                    value={wastePercent}
                    onChange={(event) => setWastePercent(event.target.value)}
                    className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm font-bold ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
              <p className="rounded-2xl bg-primary-50 px-4 py-3 text-xs leading-relaxed text-ink/70">
                {text(
                  'Retsept 1 m³ beton uchun quruq materiallarning nominal hajmiy nisbatidir. Qum namligi va shag‘al fraksiyasi suv hamda sarfni o‘zgartiradi.',
                  'Это номинальный объемный состав сухих материалов на 1 м³ бетона. Влажность песка и фракция щебня меняют расход и количество воды.',
                  'Nominal loose-volume recipe per 1 m³ of concrete. Sand moisture and aggregate grading change actual water and material demand.'
                )}
              </p>
            </>
          )}
          {tab === 'paint' && (
            <div>
              <label className="text-xs font-bold uppercase text-ink/60">
                {lang === 'ru' ? 'Количество слоёв' : lang === 'en' ? 'Coats' : 'Qatlamlar soni'}
              </label>
              <input type="number" min="1" max="5" value={coats} onChange={(e) => setCoats(e.target.value)} className="mt-1 w-full rounded-xl bg-cream px-4 py-3 text-sm font-bold ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400" />
            </div>
          )}
        </div>

        <div key={`result-${tab}`} className="anim-fade-up flex flex-col justify-between rounded-3xl bg-gradient-to-br from-forest-900 to-charcoal p-6 text-cream shadow-card-hover sm:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-primary-300">
              {tab === 'concrete'
                ? text('Zaxira bilan beton hajmi', 'Объем бетона с запасом', 'Concrete volume with allowance')
                : tab === 'roofing'
                  ? text('Profnastil listlari soni', 'Количество листов профнастила', 'Corrugated sheets needed')
                : text('Hisob-kitob natijasi', 'Результат расчёта', 'Estimated quantity')}
            </p>
            <p className="font-display mt-3 text-4xl font-extrabold text-white">
              {tab === 'concrete' ? quantityFormatter.format(resultQty) : resultQty.toLocaleString('ru-RU')}{' '}
              <span className="text-xl font-semibold text-primary-300">{resultUnit}</span>
            </p>
            <p className="mt-2 text-xs text-cream/70">{secondaryNote}</p>

            {tab === 'concrete' ? (
              <div className="mt-6 rounded-2xl bg-white/10 p-4 backdrop-blur">
                <p className="text-xs font-bold uppercase tracking-wide text-primary-200">
                  {text('Materiallar taxmini', 'Расчет материалов', 'Material estimate')}
                </p>
                <div className="mt-3 divide-y divide-white/10">
                  {concreteMaterials.map((line) => (
                    <div key={line.key} className="flex items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-cream">{line.label}</p>
                        <p className="truncate text-xs text-cream/60">
                          {line.product
                            ? pickLoc(line.product.name, lang)
                            : text('Mahsulot katalogda yo‘q', 'Товара нет в каталоге', 'Product unavailable')}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold text-white">
                          {quantityFormatter.format(line.amount)} {line.unitLabel}
                        </p>
                        {line.product && (
                          <p className="text-xs text-cream/60">
                            {formatUZS(line.amount * line.product.price, lang)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 py-3 text-sm">
                  <span className="text-cream/70">{text('Suv (taxminiy)', 'Вода (примерно)', 'Water estimate')}</span>
                  <span className="font-bold text-white">
                    {quantityFormatter.format(waterLiters)} L · W/C {waterCementRatio}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-white/10 pt-3">
                  <span className="text-sm font-semibold text-cream/80">
                    {text('Mahsulotlar taxminiy jami', 'Ориентировочная сумма', 'Estimated materials total')}
                  </span>
                  <span className="font-display text-lg font-extrabold text-emerald-300">
                    {formatUZS(estimatedTotal, lang)}
                  </span>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-cream/60">
                  {text(
                    'Bu nominal dala hisobi, beton markasi kafolati emas. Yuk ko‘taruvchi konstruksiyalar uchun loyiha/laboratoriya retsepti va qum namligini hisobga oling.',
                    'Это ориентировочный расчет, а не гарантия класса бетона. Для несущих конструкций используйте проектный/лабораторный состав и учитывайте влажность песка.',
                    'This is a nominal site estimate, not a strength guarantee. For structural work use an engineered mix design and account for sand moisture.'
                  )}
                </p>
              </div>
            ) : matchedProd && (
              <button
                type="button"
                onClick={() =>
                  setQuickView({
                    name: matchedProd.name,
                    image: matchedProd.images[0] || '',
                    price: matchedProd.price,
                    unit: matchedProd.unit,
                  })
                }
                className="group mt-6 flex w-full items-center gap-4 rounded-2xl bg-white/10 p-4 text-left backdrop-blur transition-all hover:scale-[1.02] hover:bg-white/15 hover:shadow-[0_12px_28px_rgba(249,115,22,0.2)]"
              >
                <SmartImage
                  src={matchedProd.images[0] || ''}
                  alt={pickLoc(matchedProd.name, lang)}
                  className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-white/15"
                />
                <span className="min-w-0">
                  <span className="block truncate text-xs text-cream/60">{pickLoc(matchedProd.name, lang)}</span>
                  <span className="font-display mt-1 block text-2xl font-extrabold text-emerald-300">
                    {formatUZS(estimatedTotal, lang)}
                  </span>
                  <span className="mt-1 block text-[11px] text-primary-200">{t.ad_product_name} · {t.ad_price}</span>
                </span>
              </button>
            )}
          </div>

          {tab === 'concrete' ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={addConcreteMaterials}
                disabled={!concreteProductsAvailable || !concreteStockSufficient}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-primary-500 py-3.5 text-sm font-bold text-white shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-600 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
              >
                <ShoppingCart className="h-4.5 w-4.5" />
                {text('Barcha materiallarni savatga qo‘shish', 'Добавить все материалы в корзину', 'Add all materials to cart')}
              </button>
              {(!concreteProductsAvailable || !concreteStockSufficient) && (
                <p className="mt-2 text-center text-xs text-cream/60">
                  {!concreteProductsAvailable
                    ? text('Kerakli mahsulotlardan biri katalogda mavjud emas.', 'Одного из материалов нет в каталоге.', 'A required material is unavailable.')
                    : text('Hisoblangan miqdor ombordagi zaxiradan ko‘p.', 'Расчетное количество превышает остаток.', 'Calculated quantity exceeds available stock.')}
                </p>
              )}
            </div>
          ) : matchedProd && (
            <button
              onClick={() => {
                addToCart(matchedProd!.id, Math.max(1, Math.min(matchedProd!.stock, cartQuantity)));
                const quantityLabel = tab === 'roofing'
                  ? `${resultQty} ${resultUnit} (${quantityFormatter.format(cartQuantity)} m²)`
                  : `${resultQty}`;
                showToast(`${pickLoc(matchedProd!.name, lang)} × ${quantityLabel} ${t.added_to_cart}`);
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-primary-500 py-3.5 text-sm font-bold text-white shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-600"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              {t.add_to_cart} ({tab === 'roofing'
                ? `${resultQty} ${resultUnit} · ${quantityFormatter.format(cartQuantity)} m²`
                : resultQty})
            </button>
          )}
        </div>
      </div>
    </section>
    <ProductQuickViewModal product={quickView} onClose={() => setQuickView(null)} />
    </>
  );
}
