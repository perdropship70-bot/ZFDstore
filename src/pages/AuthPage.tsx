import { AlertCircle, Lock, Mail, Phone, User } from 'lucide-react';
import { useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { formatUzPhone } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import type { UserRole } from '@/types/marketplace';

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

interface AuthPageProps {
  onSuccess: (defaultRoute: string) => void;
  nextPath?: string | null;
}

export function AuthPage({ onSuccess, nextPath }: AuthPageProps) {
  const { t } = useLang();
  const {
    backendMode,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    showToast,
  } = useMarketplace();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [error, setError] = useState('');
  const [confirmationNotice, setConfirmationNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const routeForRole = (role: UserRole) => {
    if (nextPath && nextPath.startsWith('/')) return `#${nextPath}`;
    if (role === 'boss') return '#/boss';
    if (role === 'manager') return '#/manager';
    if (role === 'admin') return '#/admin';
    return '#/client';
  };

  const roleForEmail = (emailAddress: string): UserRole => {
    const lower = emailAddress.trim().toLowerCase();
    if (lower === 'boss@qurilishbozor.uz' || lower === 'perdropship70@gmail.com') return 'boss';
    if (lower === 'yt_mrx350@gmail.com') return 'manager';
    if (lower === 'admin@qurilishbozor.uz' || lower === 'abduxalilovabduraxmon2@gmail.com') return 'admin';
    return 'client';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setConfirmationNotice('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await loginWithEmail(email, password);
        if (!res.ok) {
          setError(res.message || (res.errorKey ? t[res.errorKey] : t.auth_err_invalid));
        } else {
          showToast(t.saved_ok);
          onSuccess(routeForRole(roleForEmail(email)));
        }
      } else {
        if (password !== confirmPwd) {
          setError(t.auth_err_pwd_match);
          setBusy(false);
          return;
        }
        const res = await registerWithEmail(fullName, email, password, phone);
        if (!res.ok) {
          setError(res.message || (res.errorKey ? t[res.errorKey] : t.auth_err_fields));
        } else if (res.requiresEmailConfirmation) {
          setConfirmationNotice(t.auth_confirmation_sent);
          setPassword('');
          setConfirmPwd('');
        } else {
          showToast(t.saved_ok);
          onSuccess(nextPath ? `#${nextPath}` : '#/client');
        }
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setConfirmationNotice('');
    const isLocalMode = backendMode === 'local';
    const mockEmail = email.trim().toLowerCase();
    if (isLocalMode && !mockEmail) {
      setError(t.auth_google_local_email_required);
      return;
    }

    setBusy(true);
    try {
      const res = await loginWithGoogle(isLocalMode ? mockEmail : undefined);
      if (!res.ok) {
        setError(res.message || (res.errorKey ? t[res.errorKey] : t.auth_err_invalid));
      } else if (isLocalMode) {
        showToast(t.saved_ok);
        onSuccess(routeForRole(roleForEmail(mockEmail)));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-lg px-4 pb-20 pt-28 sm:px-6 sm:pt-32">
      <div className="anim-fade-up rounded-[2rem] bg-white p-7 shadow-card-hover ring-1 ring-charcoal/5 sm:p-9">
        <div className="flex flex-col items-center text-center">
          <BrandLogo />
          <h1 className="font-display mt-5 text-2xl font-extrabold text-charcoal sm:text-3xl">
            {mode === 'login' ? t.auth_login_title : t.auth_register_title}
          </h1>
          <p className="mt-2 max-w-sm text-sm text-ink/70">{t.auth_sub}</p>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="mt-7 flex w-full items-center justify-center gap-3 rounded-full bg-white px-5 py-3.5 text-sm font-bold text-charcoal shadow-card ring-1 ring-charcoal/15 transition-all hover:-translate-y-0.5 hover:bg-cream hover:ring-primary-400 disabled:opacity-60"
        >
          <GoogleIcon />
          {t.continue_google}
        </button>
        {backendMode === 'local' && (
          <p className="mt-2 text-center text-xs text-ink/60">{t.auth_google_local_note}</p>
        )}
        {backendMode === 'local' && mode === 'register' && (
          <p className="mt-2 text-center text-xs text-ink/60">{t.auth_email_local_note}</p>
        )}

        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink/40">
          <span className="h-px flex-1 bg-charcoal/10" />
          {t.or_email}
          <span className="h-px flex-1 bg-charcoal/10" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  {t.full_name}
                </label>
                <div className="relative mt-1">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-xl bg-cream py-3 pl-10 pr-4 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
                  {t.phone}
                </label>
                <div className="relative mt-1">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={17}
                    value={phone}
                    onChange={(e) => setPhone(formatUzPhone(e.target.value))}
                    placeholder="+998 90 123 45 67"
                    className="w-full rounded-xl bg-cream py-3 pl-10 pr-4 font-mono text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.email}
            </label>
            <div className="relative mt-1">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@gmail.com"
                className="w-full rounded-xl bg-cream py-3 pl-10 pr-4 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
              {t.password}
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full rounded-xl bg-cream py-3 pl-10 pr-4 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="text-xs font-bold uppercase tracking-wide text-ink/60">
                {t.confirm_password}
              </label>
              <div className="relative mt-1">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="••••••"
                  className="w-full rounded-xl bg-cream py-3 pl-10 pr-4 text-sm outline-none ring-1 ring-charcoal/10 focus:ring-2 focus:ring-primary-400"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="flex items-center gap-2 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </p>
          )}
          {confirmationNotice && (
            <p role="status" aria-live="polite" className="rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
              {confirmationNotice}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary-500 py-3.5 text-sm font-bold text-white shadow-card transition-all hover:-translate-y-0.5 hover:bg-primary-600 disabled:opacity-60"
          >
            {busy ? t.loading : mode === 'login' ? t.sign_in : t.register}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-ink/70">
          {mode === 'login' ? t.auth_no_account : t.auth_have_account}{' '}
          <button
            onClick={() => {
              setMode((m) => (m === 'login' ? 'register' : 'login'));
              setError('');
              setConfirmationNotice('');
            }}
            className="font-bold text-primary-600 hover:underline"
          >
            {mode === 'login' ? t.register : t.sign_in}
          </button>
        </p>
      </div>
    </section>
  );
}
