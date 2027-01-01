// Supabase Edge Function: Send Payment / Auth SMS OTP via Eskiz.uz (rate-limited + logged)
// Deploy: supabase functions deploy send-payment-sms
// Secrets (SERVER ONLY — never expose in frontend):
//   ESKIZ_EMAIL, ESKIZ_PASSWORD, ESKIZ_FROM, OTP_PEPPER, SUPABASE_SERVICE_ROLE_KEY

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex } from '../_shared/cors.ts';

const ESKIZ_EMAIL = Deno.env.get('ESKIZ_EMAIL') ?? '';
const ESKIZ_PASSWORD = Deno.env.get('ESKIZ_PASSWORD') ?? '';
const ESKIZ_FROM = Deno.env.get('ESKIZ_FROM') ?? '4546';
const OTP_PEPPER = Deno.env.get('OTP_PEPPER') ?? 'change-me-in-production';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method Not Allowed' }, 405);

  const { phone, orderNumber, purpose = 'payment' } = await req.json();
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (cleanPhone.length < 9) {
    return jsonResponse({ ok: false, error: 'Invalid phone number' }, 400);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  // Rate limit: 60s cooldown & max 5 SMS per hour per phone
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { data: recent } = await supabase
    .from('otp_codes')
    .select('created_at')
    .eq('phone', cleanPhone)
    .gte('created_at', oneHourAgo)
    .order('created_at', { ascending: false });

  if (recent && recent.length > 0) {
    const lastMs = new Date(recent[0].created_at).getTime();
    if (Date.now() - lastMs < 60 * 1000) {
      return jsonResponse({ ok: false, error: 'Please wait 60 seconds before resending' }, 429);
    }
    if (recent.length >= 5) {
      return jsonResponse({ ok: false, error: 'Hourly SMS limit reached' }, 429);
    }
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const codeHash = await sha256Hex(`${OTP_PEPPER}:${cleanPhone}:${purpose}:${code}`);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  await supabase.from('otp_codes').insert({
    phone: cleanPhone,
    purpose,
    code_hash: codeHash,
    expires_at: expiresAt,
  });

  if (!ESKIZ_EMAIL || !ESKIZ_PASSWORD) {
    await supabase.from('sms_logs').insert({
      phone: `+${cleanPhone}`,
      provider: 'eskiz',
      event_type: purpose,
      message_preview: `OTP for ${orderNumber || purpose} (credentials missing)`,
      status: 'failed',
      error_message: 'ESKIZ_EMAIL/ESKIZ_PASSWORD not set on server',
    });
    return jsonResponse({ ok: false, configured: false, error: 'SMS provider credentials not configured on server' }, 503);
  }

  // 1. Authenticate with Eskiz.uz
  const loginForm = new FormData();
  loginForm.append('email', ESKIZ_EMAIL);
  loginForm.append('password', ESKIZ_PASSWORD);
  const authRes = await fetch('https://notify.eskiz.uz/api/auth/login', { method: 'POST', body: loginForm });
  const authJson = await authRes.json();
  const token = authJson?.data?.token;

  if (!token) {
    await supabase.from('sms_logs').insert({
      phone: `+${cleanPhone}`,
      provider: 'eskiz',
      event_type: purpose,
      status: 'failed',
      error_message: 'Eskiz authentication failed',
    });
    return jsonResponse({ ok: false, error: 'SMS auth failed' }, 502);
  }

  // 2. Send SMS
  const msg = `QurilishBozor (${orderNumber || purpose}): Tasdiqlash kodi ${code}. 5 daqiqa amal qiladi.`;
  const smsForm = new FormData();
  smsForm.append('mobile_phone', cleanPhone);
  smsForm.append('message', msg);
  smsForm.append('from', ESKIZ_FROM);

  const smsRes = await fetch('https://notify.eskiz.uz/api/message/sms/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: smsForm,
  });
  const smsJson = await smsRes.json();

  await supabase.from('sms_logs').insert({
    phone: `+${cleanPhone}`,
    provider: 'eskiz',
    event_type: purpose,
    message_preview: `QurilishBozor OTP (${orderNumber || purpose})`,
    status: smsRes.ok ? 'sent' : 'failed',
    provider_ref: String(smsJson?.id || ''),
    error_message: smsRes.ok ? null : JSON.stringify(smsJson),
  });

  return jsonResponse({ ok: smsRes.ok, status: smsJson?.status || 'sent' });
});
