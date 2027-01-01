import { Database, Instagram, Mail, MapPin, Phone, Send } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';

export function Footer({ onNavigate }: { onNavigate: (target: string) => void }) {
  const { t } = useLang();
  const { settings, backendMode } = useMarketplace();
  const phoneHref = `tel:${settings.hotlinePhone.replace(/[^\d+]/g, '')}`;

  return (
    <footer className="bg-charcoal pt-16 text-cream/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-12 sm:px-6 md:grid-cols-2 lg:grid-cols-3">
        <div>
          <BrandLogo light />
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{t.footer_about}</p>
          <div className="mt-5 flex gap-3">
            {[
              { Icon: Instagram, label: 'Instagram', target: '#home' },
              { Icon: Send, label: 'Telegram', target: '#home' },
            ].map(({ Icon, label, target }) => (
              <button
                key={label}
                aria-label={label}
                onClick={() => onNavigate(target)}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-all hover:-translate-y-1 hover:bg-primary-500 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
            <a
              href={phoneHref}
              aria-label={settings.hotlinePhone}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/10 transition-all hover:-translate-y-1 hover:bg-primary-500 hover:text-white"
            >
              <Phone className="h-4 w-4" />
            </a>
          </div>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
            {t.footer_shop}
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {[
              { label: t.footer_all_products, target: '#catalog' },
              { label: t.nav_tools, target: '#catalog?cat=tools' },
              { label: t.nav_deals, target: '#deal' },
              { label: t.nav_reviews, target: '#testimonials' },
            ].map((l) => (
              <li key={l.target}>
                <button
                  onClick={() => onNavigate(l.target)}
                  className="transition-colors hover:text-primary-400"
                >
                  {l.label}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-white">
            {t.footer_contact}
          </h3>
          <ul className="mt-4 space-y-3 text-sm">
            <li>
              <a href={phoneHref} className="flex items-start gap-2.5 transition-colors hover:text-primary-300">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" />
                {settings.hotlinePhone}
              </a>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" />
              {settings.supportEmail}
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary-400" />
              {settings.address}
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs sm:flex-row sm:px-6">
          <p>© 2027 {settings.brandName}. {t.footer_rights}</p>
          <p className="flex items-center gap-1.5 text-cream/50">
            <Database className="h-3.5 w-3.5 text-primary-400" />
            {backendMode === 'supabase' ? t.footer_mode_supabase : t.footer_mode_local}
          </p>
        </div>
      </div>
    </footer>
  );
}
