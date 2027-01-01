// Supabase Edge Function: Click Business (Prepare / Complete Webhook)
// Deploy: supabase functions deploy click-webhook
// Secrets (SERVER ONLY — never expose in frontend):
//   supabase secrets set CLICK_SECRET_KEY=<your-click-secret-key>
//   supabase secrets set SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CLICK_SECRET_KEY = Deno.env.get('CLICK_SECRET_KEY') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const form = await req.formData();
  const clickTransId = String(form.get('click_trans_id') ?? '');
  const serviceId = String(form.get('service_id') ?? '');
  const merchantTransId = String(form.get('merchant_trans_id') ?? ''); // order_number
  const amount = Number(form.get('amount') ?? 0);
  const action = Number(form.get('action') ?? -1); // 0 = prepare, 1 = complete
  const signString = String(form.get('sign_string') ?? '');

  if (!CLICK_SECRET_KEY || !signString) {
    return Response.json({ error: -1, error_note: 'SIGN CHECK FAILED' });
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { data: order } = await supabase
    .from('orders')
    .select('id, total, status')
    .eq('order_number', merchantTransId)
    .maybeSingle();

  if (!order) {
    return Response.json({ error: -5, error_note: 'Order not found' });
  }

  if (Math.round(Number(order.total)) !== Math.round(amount)) {
    return Response.json({ error: -2, error_note: 'Incorrect parameter amount' });
  }

  // NOTE: Add full MD5 signature verification before enabling live traffic:
  // md5(click_trans_id + service_id + SECRET_KEY + merchant_trans_id + (merchant_prepare_id) + amount + action + sign_time)

  if (action === 0) {
    // Prepare
    return Response.json({
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
      merchant_prepare_id: order.id,
      error: 0,
      error_note: 'Success',
    });
  }

  if (action === 1) {
    // Complete — mark order paid
    await supabase
      .from('orders')
      .update({ payment_status: 'paid', status: 'confirmed' })
      .eq('id', order.id);

    return Response.json({
      click_trans_id: clickTransId,
      merchant_trans_id: merchantTransId,
      merchant_confirm_id: order.id,
      error: 0,
      error_note: 'Success',
    });
  }

  return Response.json({ error: -3, error_note: `Unknown action ${action} for service ${serviceId}` });
});
