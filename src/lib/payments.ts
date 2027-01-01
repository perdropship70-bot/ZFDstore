import type { MerchantBankAccount, PaymentMethod } from '@/types/marketplace';

/**
 * Generates public checkout redirect URLs for Uzbekistan payment gateways
 * connected to the platform's SINGLE merchant bank settlement account.
 *
 * SECURITY: Secret keys (PAYME_SECRET_KEY, CLICK_SECRET_KEY, UZUM_SECRET_KEY)
 * MUST NEVER live in frontend code — only in Supabase Edge Function secrets.
 */
export function buildGatewayCheckoutUrl(params: {
  method: PaymentMethod;
  orderNumber: string;
  amountUZS: number;
  bankAccount: MerchantBankAccount;
  returnUrl?: string;
}): string | null {
  const { method, orderNumber, amountUZS, bankAccount } = params;
  const returnUrl = params.returnUrl || `${window.location.origin}/#/client`;
  const amountTiyin = Math.round(amountUZS) * 100;

  if (method === 'payme' && bankAccount.paymeMerchantId.trim()) {
    const raw = `m=${bankAccount.paymeMerchantId.trim()};ac.order_id=${orderNumber};a=${amountTiyin};c=${returnUrl}`;
    const b64 = btoa(unescape(encodeURIComponent(raw)));
    const host = bankAccount.mode === 'live' ? 'checkout.paycom.uz' : 'test.paycom.uz';
    return `https://${host}/${b64}`;
  }

  if (method === 'click' && bankAccount.clickMerchantId.trim() && bankAccount.clickServiceId.trim()) {
    const qs = new URLSearchParams({
      service_id: bankAccount.clickServiceId.trim(),
      merchant_id: bankAccount.clickMerchantId.trim(),
      amount: String(Math.round(amountUZS)),
      transaction_param: orderNumber,
      return_url: returnUrl,
    });
    return `https://my.click.uz/services/pay?${qs.toString()}`;
  }

  if (method === 'uzum' && bankAccount.uzumMerchantId.trim()) {
    const qs = new URLSearchParams({
      merchantId: bankAccount.uzumMerchantId.trim(),
      orderId: orderNumber,
      amount: String(amountTiyin),
      returnUrl,
    });
    return `https://www.uzumbank.uz/open-service?${qs.toString()}`;
  }

  return null;
}

export function formatBankAccountNumber(hr: string): string {
  const digits = hr.replace(/\D/g, '').slice(0, 20);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function isGatewayLiveReady(bankAccount: MerchantBankAccount, method: PaymentMethod): boolean {
  if (method === 'payme') return Boolean(bankAccount.paymeMerchantId.trim());
  if (method === 'click') return Boolean(bankAccount.clickMerchantId.trim() && bankAccount.clickServiceId.trim());
  if (method === 'uzum') return Boolean(bankAccount.uzumMerchantId.trim());
  return false;
}
