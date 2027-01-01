// Supabase Edge Function: Verify SMS OTP (server-side, hashed, rate-limited, single-use)
// Deploy: supabase functions deploy verify-otp
// Secrets (SERVER ONLY): SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, OTP_PEPPER

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders, jsonResponse, sha256Hex } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const OTP_PEPPER = Deno.env.get('OTP_PEPPER') ?? 'change-me-in-production';

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);

  const { phone, code, purpose = 'phone_verify' } = await req.json();
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  const cleanCode = String(code || '').replace(/\D/g, '');

  if (cleanPhone.length < 9 || cleanCode.length !== 6) {
    return jsonResponse({ ok: false, error: 'Invalid phone or 6-digit code' }, 400);
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const { data: row, error } = await supabase
    .from('otp_codes')
    .select('*')
    .eq('phone', cleanPhone)
    .eq('purpose', purpose)
    .is('used_at', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !row) {
    return jsonResponse({ ok: false, error: 'OTP not found or already used' }, 404);
  }

  if (new Date(row.expires_at).getTime() < Date.now()) {
    return jsonResponse({ ok: false, error: 'OTP expired' }, 410);
  }

  if (row.attempts >= row.max_attempts) {
    return jsonResponse({ ok: false, error: 'Too many attempts' }, 429);
  }

  const expectedHash = await sha256Hex(`${OTP_PEPPER}:${cleanPhone}:${purpose}:${cleanCode}`);
  if (expectedHash !== row.code_hash) {
    await supabase
      .from('otp_codes')
      .update({ attempts: row.attempts + 1 })
      .eq('id', row.id);
    return jsonResponse({ ok: false, error: 'Incorrect code' }, 401);
  }

  // Mark OTP single-use consumed
  await supabase
    .from('otp_codes')
    .update({ used_at: new Date().toISOString() })
    .eq('id', row.id);

  // If authenticated user verifying their phone, mark profile verified
  const authHeader = req.headers.get('authorization');
  if (authHeader && purpose === 'phone_verify') {
    const userClient = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY') ?? '', {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (userData?.user) {
      await supabase
        .from('profiles')
        .update({ phone: `+${cleanPhone}`, phone_verified: true, phone_verified_at: new Date().toISOString() })
        .eq('id', userData.user.id);
    }
  }

  return jsonResponse({ ok: true, verified: true });
});
