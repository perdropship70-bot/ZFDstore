// Modular Payment Gateway Adapters (Payme Merchant, Payme Subscribe Tokenization,
// Click Merchant, Uzum Business, and extensible Bank Acquiring for Uzcard/Humo/Visa/Mastercard).
// SERVER-ONLY: Secrets are read strictly from Deno.env inside Supabase Edge Functions.

export type PaymentEnv = 'test' | 'live';
export type PaymentProvider = 'payme' | 'payme_subscribe' | 'click' | 'uzum' | 'bank_acquiring';

export interface CheckoutRequest {
  orderNumber: string;
  amountUZS: number;
  returnUrl: string;
  env: PaymentEnv;
  merchantId: string;
  serviceId?: string;
}

export interface CheckoutResult {
  provider: PaymentProvider;
  env: PaymentEnv;
  configured: boolean;
  checkoutUrl: string | null;
  error?: string;
}

export interface PaymentAdapter {
  provider: PaymentProvider;
  supportsCardTokenization: boolean;
  supportedCards: ('uzcard' | 'humo' | 'visa' | 'mastercard')[];
  createCheckout(req: CheckoutRequest): CheckoutResult;
}

export const paymeMerchantAdapter: PaymentAdapter = {
  provider: 'payme',
  supportsCardTokenization: false,
  supportedCards: ['uzcard', 'humo'],
  createCheckout(req) {
    if (!req.merchantId) {
      return { provider: 'payme', env: req.env, configured: false, checkoutUrl: null, error: 'PAYME Merchant ID missing' };
    }
    const tiyin = Math.round(req.amountUZS) * 100;
    const raw = `m=${req.merchantId};ac.order_id=${req.orderNumber};a=${tiyin};c=${req.returnUrl}`;
    const host = req.env === 'live' ? 'checkout.paycom.uz' : 'test.paycom.uz';
    return { provider: 'payme', env: req.env, configured: true, checkoutUrl: `https://${host}/${btoa(raw)}` };
  },
};

export const paymeSubscribeAdapter: PaymentAdapter = {
  provider: 'payme_subscribe',
  supportsCardTokenization: true,
  supportedCards: ['uzcard', 'humo'],
  createCheckout(req) {
    // Payme Subscribe API uses JSON-RPC (cards.create, cards.verify, receipts.create, receipts.pay)
    // directly server-to-server with PAYME_SUBSCRIBE_KEY.
    const host = req.env === 'live' ? 'https://checkout.paycom.uz/api' : 'https://checkout.test.paycom.uz/api';
    if (!req.merchantId) {
      return { provider: 'payme_subscribe', env: req.env, configured: false, checkoutUrl: null, error: 'Payme Subscribe X-Auth Merchant ID missing' };
    }
    return { provider: 'payme_subscribe', env: req.env, configured: true, checkoutUrl: host };
  },
};

export const clickMerchantAdapter: PaymentAdapter = {
  provider: 'click',
  supportsCardTokenization: false,
  supportedCards: ['uzcard', 'humo'],
  createCheckout(req) {
    if (!req.merchantId || !req.serviceId) {
      return { provider: 'click', env: req.env, configured: false, checkoutUrl: null, error: 'Click Merchant ID / Service ID missing' };
    }
    const qs = new URLSearchParams({
      service_id: req.serviceId,
      merchant_id: req.merchantId,
      amount: String(Math.round(req.amountUZS)),
      transaction_param: req.orderNumber,
      return_url: req.returnUrl,
    });
    return { provider: 'click', env: req.env, configured: true, checkoutUrl: `https://my.click.uz/services/pay?${qs.toString()}` };
  },
};

export const uzumBusinessAdapter: PaymentAdapter = {
  provider: 'uzum',
  supportsCardTokenization: false,
  supportedCards: ['uzcard', 'humo', 'visa', 'mastercard'],
  createCheckout(req) {
    if (!req.merchantId) {
      return { provider: 'uzum', env: req.env, configured: false, checkoutUrl: null, error: 'Uzum Merchant ID missing' };
    }
    const tiyin = Math.round(req.amountUZS) * 100;
    const qs = new URLSearchParams({
      merchantId: req.merchantId,
      orderId: req.orderNumber,
      amount: String(tiyin),
      returnUrl: req.returnUrl,
    });
    return { provider: 'uzum', env: req.env, configured: true, checkoutUrl: `https://www.uzumbank.uz/open-service?${qs.toString()}` };
  },
};

export const bankAcquiringAdapter: PaymentAdapter = {
  provider: 'bank_acquiring',
  supportsCardTokenization: true,
  supportedCards: ['uzcard', 'humo', 'visa', 'mastercard'],
  createCheckout(req) {
    // Extensible adapter for Kapitalbank / Ipak Yo'li / TBC / NBU Visa+Mastercard acquiring
    return {
      provider: 'bank_acquiring',
      env: req.env,
      configured: false,
      checkoutUrl: null,
      error: 'Bank acquiring API endpoint requires a signed merchant agreement with your acquiring bank.',
    };
  },
};

export const PAYMENT_ADAPTERS: Record<PaymentProvider, PaymentAdapter> = {
  payme: paymeMerchantAdapter,
  payme_subscribe: paymeSubscribeAdapter,
  click: clickMerchantAdapter,
  uzum: uzumBusinessAdapter,
  bank_acquiring: bankAcquiringAdapter,
};
