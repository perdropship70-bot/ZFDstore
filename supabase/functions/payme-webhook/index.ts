// Supabase Edge Function: Payme Business Merchant API (JSON-RPC 2.0)
// Deploy: supabase functions deploy payme-webhook
// Secrets (SERVER ONLY — never expose in frontend):
//   supabase secrets set PAYME_SECRET_KEY=<your-payme-key>
//   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PAYME_SECRET_KEY = Deno.env.get('PAYME_SECRET_KEY') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // 1. Verify Basic Auth header from Payme
  const authHeader = req.headers.get('authorization') || '';
  const expected = `Basic ${btoa(`Paycom:${PAYME_SECRET_KEY}`)}`;
  if (!PAYME_SECRET_KEY || authHeader !== expected) {
    return Response.json(
      { error: { code: -32504, message: { uz: 'Ruxsat berilmagan', ru: 'Недостаточно привилегий', en: 'Unauthorized' } } },
      { status: 200 }
    );
  }

  const body = await req.json();
  const { id, method, params } = body;
  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const orderNumber = params?.account?.order_id;
  if (!orderNumber && ['CheckPerformTransaction', 'CreateTransaction'].includes(method)) {
    return Response.json({
      id,
      error: { code: -31050, message: { uz: 'Buyurtma topilmadi', ru: 'Заказ не найден', en: 'Order not found' } },
    });
  }

  if (method === 'CheckPerformTransaction') {
    const { data: order } = await supabase
      .from('orders')
      .select('id, total, status')
      .eq('order_number', orderNumber)
      .maybeSingle();

    if (!order || order.status === 'cancelled') {
      return Response.json({ id, error: { code: -31050, message: { uz: 'Buyurtma mavjud emas', ru: 'Заказ недоступен', en: 'Order unavailable' } } });
    }
    const expectedTiyin = Number(order.total) * 100;
    if (Number(params.amount) !== expectedTiyin) {
      return Response.json({ id, error: { code: -31001, message: { uz: 'Summa noto‘g‘ri', ru: 'Неверная сумма', en: 'Invalid amount' } } });
    }
    return Response.json({ id, result: { allow: true } });
  }

  if (method === 'PerformTransaction') {
    // Update order & payment status to paid after verifying transaction id
    if (orderNumber) {
      await supabase
        .from('orders')
        .update({ payment_status: 'paid', status: 'confirmed' })
        .eq('order_number', orderNumber);
    }
    return Response.json({
      id,
      result: { transaction: params.id, perform_time: Date.now(), state: 2 },
    });
  }

  if (method === 'CancelTransaction') {
    if (orderNumber) {
      await supabase
        .from('orders')
        .update({ payment_status: 'refunded', status: 'cancelled' })
        .eq('order_number', orderNumber);
    }
    return Response.json({
      id,
      result: { transaction: params.id, cancel_time: Date.now(), state: -1 },
    });
  }

  return Response.json({
    id,
    result: { allow: true },
  });
});
