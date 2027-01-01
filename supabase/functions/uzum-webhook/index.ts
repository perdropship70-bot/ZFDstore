// Supabase Edge Function: Uzum Bank / Uzum Business Webhook Handler
// Deploy: supabase functions deploy uzum-webhook
// Secrets (SERVER ONLY): UZUM_SECRET_KEY, SUPABASE_SERVICE_ROLE_KEY

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { jsonResponse } from '../_shared/cors.ts';

const UZUM_SECRET_KEY = Deno.env.get('UZUM_SECRET_KEY') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

serve(async (req) => {
  if (req.method !== 'POST') return jsonResponse({ error: 'Method Not Allowed' }, 405);

  const signature = req.headers.get('x-uzum-signature') || '';
  if (!UZUM_SECRET_KEY || !signature) {
    return jsonResponse({ error: 'UNAUTHORIZED', message: 'Missing webhook signature or secret' }, 401);
  }

  const body = await req.json();
  const { orderId: orderNumber, transactionId, status, amount } = body;
  if (!orderNumber) return jsonResponse({ error: 'INVALID_ORDER' }, 400);

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { data: order } = await supabase
    .from('orders')
    .select('id, total')
    .eq('order_number', orderNumber)
    .maybeSingle();

  if (!order) return jsonResponse({ error: 'ORDER_NOT_FOUND' }, 404);

  const expectedTiyin = Number(order.total) * 100;
  if (amount !== undefined && Number(amount) !== expectedTiyin) {
    return jsonResponse({ error: 'INVALID_AMOUNT' }, 400);
  }

  const txState = status === 'CONFIRMED' ? 'paid' : status === 'REVERSED' ? 'refunded' : 'failed';

  await supabase.from('payment_transactions').insert({
    order_id: order.id,
    provider: 'uzum',
    external_tx_id: String(transactionId || ''),
    state: txState,
    amount_uzs: Number(order.total),
    raw_payload: body,
  });

  if (txState === 'paid') {
    await supabase.from('orders').update({ payment_status: 'paid', status: 'confirmed' }).eq('id', order.id);
  } else if (txState === 'refunded') {
    await supabase.from('orders').update({ payment_status: 'refunded', status: 'cancelled' }).eq('id', order.id);
  }

  return jsonResponse({ status: 'OK', transactionId });
});
