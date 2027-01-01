// Supabase Edge Function: Create server-verified payment checkout session
// Supports Payme, Click, and Uzum Business (provider-hosted checkout — NO raw cards touched).
// Deploy: supabase functions deploy create-payment

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);

  const { orderId, method, returnUrl } = await req.json();
  if (!orderId || !['payme', 'click', 'uzum'].includes(method)) {
    return jsonResponse({ ok: false, error: 'Invalid orderId or payment method' }, 400);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { data: order, error } = await supabase
    .from('orders')
    .select('id, order_number, total, status')
    .eq('id', orderId)
    .maybeSingle();

  if (error || !order || order.status === 'cancelled') {
    return jsonResponse({ ok: false, error: 'Order not available' }, 404);
  }

  const { data: settings } = await supabase
    .from('platform_settings')
    .select('bank_account')
    .eq('id', 1)
    .maybeSingle();

  const ba = settings?.bank_account || {};
  const amountUzs = Number(order.total);
  const amountTiyin = amountUzs * 100;
  const safeReturn = returnUrl || 'https://qurilishbozor.uz/#/client';

  let checkoutUrl: string | null = null;
  if (method === 'payme' && ba.paymeMerchantId) {
    const raw = `m=${ba.paymeMerchantId};ac.order_id=${order.order_number};a=${amountTiyin};c=${safeReturn}`;
    const host = ba.mode === 'live' ? 'checkout.paycom.uz' : 'test.paycom.uz';
    checkoutUrl = `https://${host}/${btoa(raw)}`;
  } else if (method === 'click' && ba.clickMerchantId && ba.clickServiceId) {
    const qs = new URLSearchParams({
      service_id: String(ba.clickServiceId),
      merchant_id: String(ba.clickMerchantId),
      amount: String(amountUzs),
      transaction_param: String(order.order_number),
      return_url: safeReturn,
    });
    checkoutUrl = `https://my.click.uz/services/pay?${qs.toString()}`;
  } else if (method === 'uzum' && ba.uzumMerchantId) {
    const qs = new URLSearchParams({
      merchantId: String(ba.uzumMerchantId),
      orderId: String(order.order_number),
      amount: String(amountTiyin),
      returnUrl: safeReturn,
    });
    checkoutUrl = `https://www.uzumbank.uz/open-service?${qs.toString()}`;
  }

  await supabase.from('payment_transactions').insert({
    order_id: order.id,
    provider: method,
    state: 'pending',
    amount_uzs: amountUzs,
    raw_payload: { mode: ba.mode || 'test', configured: Boolean(checkoutUrl) },
  });

  if (!checkoutUrl) {
    return jsonResponse({
      ok: false,
      configured: false,
      error: `${method.toUpperCase()} Merchant ID is not configured yet in Admin → Settings.`,
    }, 503);
  }

  return jsonResponse({ ok: true, configured: true, mode: ba.mode || 'test', checkoutUrl });
});
