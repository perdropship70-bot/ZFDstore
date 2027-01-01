// Multi-provider SMS fallback system: Eskiz.uz (primary) -> PlayMobile (secondary)
// SERVER-ONLY: never import into frontend code.

export interface SmsSendResult {
  ok: boolean;
  provider: 'eskiz' | 'playmobile' | 'none';
  ref?: string;
  error?: string;
}

async function sendViaEskiz(phone: string, message: string): Promise<SmsSendResult> {
  const email = Deno.env.get('ESKIZ_EMAIL') ?? '';
  const password = Deno.env.get('ESKIZ_PASSWORD') ?? '';
  const from = Deno.env.get('ESKIZ_FROM') ?? '4546';
  if (!email || !password) return { ok: false, provider: 'eskiz', error: 'Eskiz credentials missing' };

  const loginForm = new FormData();
  loginForm.append('email', email);
  loginForm.append('password', password);
  const authRes = await fetch('https://notify.eskiz.uz/api/auth/login', { method: 'POST', body: loginForm });
  const authJson = await authRes.json();
  const token = authJson?.data?.token;
  if (!token) return { ok: false, provider: 'eskiz', error: 'Eskiz auth failed' };

  const smsForm = new FormData();
  smsForm.append('mobile_phone', phone);
  smsForm.append('message', message);
  smsForm.append('from', from);

  const res = await fetch('https://notify.eskiz.uz/api/message/sms/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: smsForm,
  });
  const json = await res.json();
  return {
    ok: res.ok,
    provider: 'eskiz',
    ref: json?.id ? String(json.id) : undefined,
    error: res.ok ? undefined : JSON.stringify(json),
  };
}

async function sendViaPlayMobile(phone: string, message: string): Promise<SmsSendResult> {
  const login = Deno.env.get('PLAYMOBILE_LOGIN') ?? '';
  const password = Deno.env.get('PLAYMOBILE_PASSWORD') ?? '';
  const originator = Deno.env.get('PLAYMOBILE_ORIGINATOR') ?? '3700';
  if (!login || !password) return { ok: false, provider: 'playmobile', error: 'PlayMobile credentials missing' };

  const res = await fetch('https://send.smsxabar.uz/broker-api/send', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${login}:${password}`)}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        {
          recipient: phone,
          'message-id': `qb-${Date.now()}`,
          sms: { originator, content: { text: message } },
        },
      ],
    }),
  });

  return {
    ok: res.ok,
    provider: 'playmobile',
    error: res.ok ? undefined : `PlayMobile HTTP ${res.status}`,
  };
}

export async function sendSmsWithFallback(phone: string, message: string): Promise<SmsSendResult> {
  const cleanPhone = phone.replace(/\D/g, '');
  const first = await sendViaEskiz(cleanPhone, message);
  if (first.ok) return first;

  const second = await sendViaPlayMobile(cleanPhone, message);
  if (second.ok) return second;

  return {
    ok: false,
    provider: 'none',
    error: `Primary (Eskiz): ${first.error} | Fallback (PlayMobile): ${second.error}`,
  };
}
