import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';

export function UnauthorizedPage({ onNavigate }: { onNavigate: (target: string) => void }) {
  const { t } = useLang();
  const { currentUser } = useMarketplace();

  const myPanel =
    currentUser?.role === 'boss'
      ? '#/boss'
      : currentUser?.role === 'manager'
      ? '#/manager'
      : currentUser?.role === 'admin'
      ? '#/admin'
      : currentUser?.role === 'seller'
      ? '#/seller'
      : '#/client';

  return (
    <section className="mx-auto max-w-xl px-4 pb-24 pt-32 text-center sm:px-6">
      <div className="anim-fade-up rounded-[2rem] bg-white p-10 shadow-card-hover ring-1 ring-red-100">
        <span className="mx-auto grid h-20 w-20 place-items-center rounded-3xl bg-red-100 text-red-600">
          <ShieldAlert className="h-10 w-10" />
        </span>
        <h1 className="font-display mt-6 text-2xl font-extrabold text-charcoal sm:text-3xl">
          {t.unauthorized_title}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink/70">{t.unauthorized_sub}</p>
        {currentUser && (
          <p className="mt-4 inline-block rounded-full bg-cream px-4 py-1.5 text-xs font-bold uppercase text-ink/70 ring-1 ring-charcoal/10">
            {currentUser.email} · {currentUser.role}
          </p>
        )}
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button
            onClick={() => onNavigate(currentUser ? myPanel : '#/auth')}
            className="rounded-full bg-primary-500 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-primary-600"
          >
            {currentUser ? t.go_my_panel : t.sign_in}
          </button>
          <button
            onClick={() => onNavigate('#/')}
            className="flex items-center gap-2 rounded-full bg-cream px-6 py-3 text-sm font-bold text-charcoal ring-1 ring-charcoal/10 hover:bg-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {t.go_home}
          </button>
        </div>
      </div>
    </section>
  );
}
