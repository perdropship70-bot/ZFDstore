import {
  Briefcase,
  ChevronDown,
  CreditCard,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCcw,
  Search,
  Shield,
  ShieldCheck,
  ShoppingCart,
  Store,
  TrendingUp,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useReveal } from '@/lib/hooks';
import { languages } from '@/lib/i18n';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';

interface HeaderProps {
  onOpenCart: () => void;
  onNavigate: (target: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currentPath: string;
}

export function Logo({ light = false }: { light?: boolean }) {
  return <BrandLogo light={light} />;
}

export function Header({
  onOpenCart,
  onNavigate,
  searchQuery,
  onSearchChange,
  currentPath,
}: HeaderProps) {
  const { lang, t, setLang } = useLang();
  const { currentUser, cartCount, logout } = useMarketplace();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const navLinks = [
    { label: t.nav_home, target: '#home' },
    { label: t.nav_materials, target: '#catalog' },
    { label: lang === 'ru' ? 'Калькулятор' : lang === 'en' ? 'Calculator' : 'Kalkulyator', target: '#/calculators' },
    { label: t.nav_deals, target: '#deal' },
    { label: t.nav_reviews, target: '#testimonials' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node)) setUserMenuOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (searchOpen) setTimeout(() => searchInputRef.current?.focus(), 60);
  }, [searchOpen]);

  const go = (target: string) => {
    setMenuOpen(false);
    setUserMenuOpen(false);
    onNavigate(target);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    onNavigate('#catalog');
  };

  const isStorefront = currentPath === '/' || currentPath.startsWith('/product/');
  const currentLangObj = languages.find((l) => l.code === lang) || languages[0];

  const defaultPanelRoute =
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
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled || !isStorefront
          ? 'bg-cream/70 shadow-card backdrop-blur-xl'
          : 'bg-cream/60 backdrop-blur-lg'
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 transition-all duration-300 sm:gap-4 sm:px-6 ${
          scrolled || !isStorefront ? 'py-2.5' : 'py-3.5'
        }`}
      >
        <button onClick={() => go('#/')} aria-label="QurilishBozor home" className="anim-drop-down shrink-0">
          <BrandLogo />
        </button>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {navLinks.map((l) => (
            <button
              key={l.target}
              onClick={() => go(l.target)}
              className="group relative rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:text-primary-600"
            >
              {l.label}
              <span className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 rounded-full bg-primary-500 transition-transform duration-300 group-hover:scale-x-100" />
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Search button */}
          <button
            onClick={() => setSearchOpen((v) => !v)}
            aria-label={t.search}
            className="grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-primary-100 hover:text-primary-600"
          >
            {searchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
          </button>

          {/* Language switcher */}
          <div ref={langRef} className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              aria-label="Language"
              className="flex h-10 items-center gap-1 rounded-full bg-white/80 px-2.5 text-xs font-bold text-charcoal ring-1 ring-charcoal/10 transition-colors hover:ring-primary-400 sm:px-3"
            >
              <Globe className="h-3.5 w-3.5 text-primary-500" />
              <span>{currentLangObj.short}</span>
              <ChevronDown className="h-3 w-3 text-ink/50" />
            </button>
            {langOpen && (
              <div className="anim-fade-up absolute right-0 top-12 z-50 w-40 overflow-hidden rounded-2xl bg-white p-1.5 shadow-card-hover ring-1 ring-charcoal/10">
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => {
                      setLang(l.code);
                      setLangOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                      lang === l.code
                        ? 'bg-primary-50 text-primary-700'
                        : 'text-ink hover:bg-cream'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span>{l.flag}</span>
                      <span>{l.label}</span>
                    </span>
                    <span className="text-[11px] font-bold opacity-60">{l.short}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Auth / Panel dropdown */}
          <div ref={userRef} className="relative hidden sm:block">
            {currentUser ? (
              <>
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex h-10 items-center gap-2 rounded-full bg-white/90 pl-1.5 pr-3 text-sm font-semibold text-charcoal ring-1 ring-charcoal/10 transition-all hover:ring-primary-400"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-500 text-xs font-bold text-white uppercase">
                    {currentUser.fullName.charAt(0)}
                  </span>
                  <span className="hidden max-w-[100px] truncate md:inline">
                    {currentUser.fullName.split(' ')[0]}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink/50" />
                </button>
                {userMenuOpen && (
                  <div className="anim-fade-up absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl bg-white p-2 shadow-card-hover ring-1 ring-charcoal/10">
                    <div className="border-b border-charcoal/10 px-3 py-2.5">
                      <p className="truncate text-sm font-bold text-charcoal">{currentUser.fullName}</p>
                      <p className="truncate text-xs text-ink/60">{currentUser.email}</p>
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-bold uppercase text-primary-700">
                        {currentUser.role === 'boss'
                          ? t.role_boss
                          : currentUser.role === 'manager'
                          ? t.role_manager
                          : currentUser.role === 'admin'
                          ? t.role_admin
                          : currentUser.role === 'seller'
                          ? t.role_seller
                          : t.role_client}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-0.5">
                      <button
                        onClick={() => go('#/client')}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream"
                      >
                        <User className="h-4 w-4 text-primary-500" />
                        {t.panel_client}
                      </button>
                      {(currentUser.role === 'seller' || currentUser.role === 'admin' || currentUser.role === 'manager' || currentUser.role === 'boss') && (
                        <button
                          onClick={() => go('#/seller')}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream"
                        >
                          <Store className="h-4 w-4 text-emerald-600" />
                          {t.panel_seller}
                        </button>
                      )}
                      {(currentUser.role === 'admin' || currentUser.role === 'manager' || currentUser.role === 'boss') && (
                        <button
                          onClick={() => go('#/admin')}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream"
                        >
                          <Shield className="h-4 w-4 text-indigo-600" />
                          {t.panel_admin}
                        </button>
                      )}
                      {(currentUser.role === 'manager' || currentUser.role === 'boss') && (
                        <button
                          onClick={() => go('#/manager')}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream"
                        >
                          <Briefcase className="h-4 w-4 text-amber-600" />
                          {t.panel_manager}
                        </button>
                      )}
                      {currentUser.role === 'boss' && (
                        <button
                          onClick={() => go('#/boss')}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-cream"
                        >
                          <TrendingUp className="h-4 w-4 text-forest-600" />
                          {t.panel_boss}
                        </button>
                      )}
                    </div>
                    <div className="mt-1.5 border-t border-charcoal/10 pt-1.5">
                      <button
                        onClick={async () => {
                          setUserMenuOpen(false);
                          await logout();
                          onNavigate('#/');
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-4 w-4" />
                        {t.sign_out}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <button
                onClick={() => go('#/auth')}
                className="flex h-10 items-center gap-1.5 rounded-full bg-white/90 px-4 text-sm font-semibold text-charcoal ring-1 ring-charcoal/10 transition-all hover:bg-white hover:ring-primary-400"
              >
                <User className="h-4 w-4 text-primary-500" />
                <span>{t.sign_in}</span>
              </button>
            )}
          </div>

          {/* Cart button */}
          <button
            onClick={onOpenCart}
            aria-label="Open cart"
            className="group relative flex h-10 items-center gap-2 rounded-full bg-charcoal px-3.5 text-sm font-semibold text-cream transition-all hover:bg-primary-600 sm:px-4"
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden md:inline">{t.cart}</span>
            {cartCount > 0 && (
              <span
                key={cartCount}
                className="anim-bounce-in absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary-500 px-1 text-[11px] font-bold text-white ring-2 ring-cream"
              >
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile menu */}
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={t.menu}
            className="grid h-10 w-10 place-items-center rounded-full text-ink transition-colors hover:bg-primary-100 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-primary-100 bg-white/95 backdrop-blur-md">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3 sm:px-6">
            <Search className="h-5 w-5 shrink-0 text-primary-500" />
            <input
              ref={searchInputRef}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.search_placeholder}
              className="w-full bg-transparent text-sm font-medium text-charcoal outline-none placeholder:text-ink/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="rounded-full p-1 text-ink/40 hover:bg-cream hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className="shrink-0 rounded-full bg-primary-500 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-primary-600"
            >
              {t.search}
            </button>
          </form>
        </div>
      )}

      {/* Mobile nav drawer */}
      <div
        className={`overflow-hidden bg-cream/95 shadow-card backdrop-blur-md transition-all duration-300 lg:hidden ${
          menuOpen ? 'max-h-[540px] border-t border-primary-100' : 'max-h-0'
        }`}
      >
        <nav className="flex flex-col gap-1 p-3">
          {navLinks.map((l) => (
            <button
              key={l.target}
              onClick={() => go(l.target)}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-left font-medium text-ink transition-colors hover:bg-primary-50 hover:text-primary-600"
            >
              {l.label}
              <ChevronDown className="h-4 w-4 -rotate-90 text-primary-400" />
            </button>
          ))}
          <div className="my-1 border-t border-charcoal/10" />
          {currentUser ? (
            <>
              <button
                onClick={() => go(defaultPanelRoute)}
                className="flex items-center gap-2 rounded-xl bg-primary-50 px-4 py-3 text-left font-semibold text-primary-700"
              >
                <LayoutDashboard className="h-4 w-4" />
                {t.my_panel} ({currentUser.role})
              </button>
              <button
                onClick={() => go('#/client')}
                className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-white"
              >
                <User className="h-4 w-4 text-primary-500" />
                {t.panel_client}
              </button>
              {(currentUser.role === 'admin' || currentUser.role === 'manager' || currentUser.role === 'boss') && (
                <button
                  onClick={() => go('#/admin')}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-white"
                >
                  <Shield className="h-4 w-4 text-indigo-600" />
                  {t.panel_admin}
                </button>
              )}
              {(currentUser.role === 'manager' || currentUser.role === 'boss') && (
                <button
                  onClick={() => go('#/manager')}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-white"
                >
                  <Briefcase className="h-4 w-4 text-amber-600" />
                  {t.panel_manager}
                </button>
              )}
              {currentUser.role === 'boss' && (
                <button
                  onClick={() => go('#/boss')}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-medium text-ink hover:bg-white"
                >
                  <TrendingUp className="h-4 w-4 text-forest-600" />
                  {t.panel_boss}
                </button>
              )}
              <button
                onClick={async () => {
                  setMenuOpen(false);
                  await logout();
                  onNavigate('#/');
                }}
                className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50"
              >
                <LogOut className="h-4 w-4" />
                {t.sign_out}
              </button>
            </>
          ) : (
            <button
              onClick={() => go('#/auth')}
              className="flex items-center justify-center gap-2 rounded-full bg-charcoal px-4 py-3 font-semibold text-cream"
            >
              <User className="h-4 w-4" />
              {t.sign_in} / {t.register}
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

export function PerksStrip() {
  const { t } = useLang();
  const sectionRef = useReveal<HTMLElement>();
  const perks = [
    { icon: Package, title: t.perks_free_title, text: t.perks_free_text },
    { icon: ShieldCheck, title: t.perks_warranty_title, text: t.perks_warranty_text },
    { icon: RefreshCcw, title: t.perks_return_title, text: t.perks_return_text },
    { icon: CreditCard, title: t.perks_installment_title, text: t.perks_installment_text },
  ];

  return (
    <section ref={sectionRef} className="border-y border-primary-100 bg-white/60">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        {perks.map((p, i) => (
          <div
            key={p.title}
            style={{ '--reveal-delay': `${i * 80}ms` } as React.CSSProperties}
            className="reveal flex items-start gap-3"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary-100 text-primary-600">
              <p.icon className="h-5 w-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold text-charcoal">{p.title}</p>
              <p className="mt-0.5 text-sm leading-relaxed text-ink/70">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
