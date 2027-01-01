import type { Lang, LocalizedText, OrderStatus, PaymentMethod, PaymentStatus } from '@/types/marketplace';

/**
 * Formats integer amounts in Uzbek so'm (UZS) with proper space thousands separators.
 * Examples:
 *  uz: "89 000 so'm"
 *  ru: "89 000 сум"
 *  en: "89 000 UZS"
 */
export function formatUZS(amount: number, lang: Lang = 'uz'): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  if (lang === 'ru') return `${formatted} сум`;
  if (lang === 'en') return `${formatted} UZS`;
  return `${formatted} so'm`;
}

export function formatShortUZS(amount: number, lang: Lang = 'uz'): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    const v = (abs / 1_000_000_000).toFixed(1).replace('.0', '');
    return `${sign}${v} ${lang === 'ru' ? 'млрд' : lang === 'en' ? 'B' : 'mlrd'}`;
  }
  if (abs >= 1_000_000) {
    const v = (abs / 1_000_000).toFixed(1).replace('.0', '');
    return `${sign}${v} ${lang === 'ru' ? 'млн' : lang === 'en' ? 'M' : 'mln'}`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)} ${lang === 'ru' ? 'тыс' : lang === 'en' ? 'K' : 'ming'}`;
  }
  return `${sign}${Math.round(abs)}`;
}

export function pickLoc(text: LocalizedText | string | undefined, lang: Lang): string {
  if (!text) return '';
  if (typeof text === 'string') return text;
  return text[lang] || text.uz || text.en || text.ru || '';
}

export function formatDate(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ';
  try {
    return d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

export function formatDateTime(iso: string, lang: Lang): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const locale = lang === 'ru' ? 'ru-RU' : lang === 'en' ? 'en-GB' : 'uz-UZ';
  try {
    return d.toLocaleString(locale, {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return d.toISOString().slice(0, 16).replace('T', ' ');
  }
}

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  new: 'bg-blue-100 text-blue-800 ring-blue-200',
  confirmed: 'bg-indigo-100 text-indigo-800 ring-indigo-200',
  processing: 'bg-amber-100 text-amber-800 ring-amber-200',
  shipped: 'bg-orange-100 text-orange-800 ring-orange-200',
  delivered: 'bg-forest-100 text-forest-800 ring-forest-200',
  cancelled: 'bg-red-100 text-red-700 ring-red-200',
};

export const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  pending: 'bg-amber-100 text-amber-800',
  paid: 'bg-forest-100 text-forest-800',
  settled: 'bg-emerald-100 text-emerald-800',
  refunded: 'bg-slate-200 text-slate-700',
  failed: 'bg-red-100 text-red-700',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, LocalizedText> = {
  payme: { uz: 'Payme', ru: 'Payme', en: 'Payme' },
  click: { uz: 'Click', ru: 'Click', en: 'Click' },
  uzum: { uz: 'Uzum Bank', ru: 'Uzum Bank', en: 'Uzum Bank' },
  cash: { uz: 'Naqd / Yetkazishda', ru: 'Наличными при доставке', en: 'Cash on delivery' },
  transfer: { uz: "Pul o'tkazish (B2B)", ru: 'Банковский перевод (B2B)', en: 'Bank transfer (B2B)' },
};

/**
 * Auto-formats Uzbekistan phone numbers like card inputs:
 *   "901234567"    -> "+998 90 123 45 67"
 *   "998901234567" -> "+998 90 123 45 67"
 */
export function formatUzPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('998')) {
    digits = digits.slice(3);
  }
  digits = digits.slice(0, 9);
  if (!digits) return '';
  const p1 = digits.slice(0, 2);
  const p2 = digits.slice(2, 5);
  const p3 = digits.slice(5, 7);
  const p4 = digits.slice(7, 9);
  let out = '+998';
  if (p1) out += ` ${p1}`;
  if (p2) out += ` ${p2}`;
  if (p3) out += ` ${p3}`;
  if (p4) out += ` ${p4}`;
  return out;
}

export const UZ_REGIONS = [
  'Toshkent shahri',
  'Toshkent viloyati',
  'Samarqand',
  'Buxoro',
  'Farg‘ona',
  'Andijon',
  'Namangan',
  'Qashqadaryo',
  'Surxondaryo',
  'Xorazm',
  'Navoiy',
  'Jizzax',
  'Sirdaryo',
  'Qoraqalpog‘iston',
];

export function exportToCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = '\uFEFF' + [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportToPDF(title: string, headers: string[], rows: (string | number)[][]): boolean {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;

  const escapeHTML = (value: string | number) =>
    String(value ?? '').replace(/[&<>"']/g, (character) => {
      const entities: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return entities[character];
    });
  const tableHeaders = headers.map((header) => `<th>${escapeHTML(header)}</th>`).join('');
  const tableRows = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escapeHTML(cell)}</td>`).join('')}</tr>`)
    .join('');

  printWindow.document.open();
  printWindow.document.write(`<!doctype html>
    <html lang="uz">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>${escapeHTML(title)}</title>
        <style>
          @page { size: A4 landscape; margin: 12mm; }
          body { color: #1f1b16; font: 12px Arial, sans-serif; }
          h1 { margin: 0 0 6px; font-size: 20px; }
          p { margin: 0 0 16px; color: #666; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #d8d2ca; padding: 6px 8px; text-align: left; vertical-align: top; }
          th { background: #f4eee5; font-weight: 700; }
          tbody tr:nth-child(even) { background: #faf8f5; }
          tr { break-inside: avoid; }
        </style>
      </head>
      <body>
        <h1>${escapeHTML(title)}</h1>
        <p>Qurilish Bozor · ${new Date().toLocaleString('uz-UZ')} · ${rows.length} ta yozuv</p>
        <table>
          <thead><tr>${tableHeaders}</tr></thead>
          <tbody>${tableRows}</tbody>
        </table>
      </body>
    </html>`);
  printWindow.document.close();
  window.setTimeout(() => {
    if (printWindow.closed) return;
    printWindow.focus();
    printWindow.print();
  }, 250);

  return true;
}
