import { useCallback, useEffect, useState } from 'react';
import { CartDrawer } from '@/components/CartDrawer';
import { Catalog, NewArrivals } from '@/components/Catalog';
import { Footer } from '@/components/Footer';
import { Header, PerksStrip } from '@/components/Header';
import { Hero } from '@/components/Hero';
import { ProductDetail } from '@/components/ProductDetail';
import { DealBlock, Testimonials } from '@/components/Sections';
import { SpotlightCards } from '@/components/SpotlightCards';
import { flyToCart } from '@/lib/hooks';
import { pickLoc } from '@/lib/format';
import { useLang } from '@/lib/LangContext';
import { useMarketplace } from '@/lib/store';
import { AdminPanel } from '@/pages/AdminPanel';
import { AuthPage } from '@/pages/AuthPage';
import { BossPanel } from '@/pages/BossPanel';
import { CalculatorsPage } from '@/pages/CalculatorsPage';
import { ClientPanel } from '@/pages/ClientPanel';
import { DealsPage } from '@/pages/DealsPage';
import { ManagerPanel } from '@/pages/ManagerPanel';
import { SellerPanel } from '@/pages/SellerPanel';
import { UnauthorizedPage } from '@/pages/UnauthorizedPage';
import type { Product } from '@/types/marketplace';

interface ParsedRoute {
  path: string;
  query: URLSearchParams;
}

function parseHash(): ParsedRoute {
  const raw = window.location.hash || '#/';
  if (raw.startsWith('#/')) {
    const clean = raw.slice(1); // "/admin?tab=orders"
    const [p, qs] = clean.split('?');
    return { path: p || '/', query: new URLSearchParams(qs || '') };
  }
  return { path: '/', query: new URLSearchParams() };
}

export default function App() {
  const { lang, t } = useLang();
  const { products, currentUser, loading, addToCart, toast, showToast } = useMarketplace();

  const [route, setRoute] = useState<ParsedRoute>(() => parseHash());
  const [catalogFilter, setCatalogFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartOpen, setCartOpen] = useState<boolean>(false);

  const cartBtnRef = useCallback(
    () => document.querySelector<HTMLElement>('[aria-label="Open cart"]'),
    []
  );

  useEffect(() => {
    const onHash = () => {
      setRoute(parseHash());
      setCartOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    document.body.style.overflow = cartOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [cartOpen]);

  const navigate = useCallback((target: string) => {
    setCartOpen(false);
    if (target.startsWith('#/')) {
      window.location.hash = target;
      setRoute(parseHash());
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (target === '#home') {
      window.location.hash = '#/';
      setRoute({ path: '/', query: new URLSearchParams() });
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
      return;
    }
    if (target.startsWith('#catalog?cat=')) {
      const cat = target.split('=')[1];
      setCatalogFilter(cat || 'all');
      window.location.hash = '#/';
      setRoute({ path: '/', query: new URLSearchParams() });
      setTimeout(() => document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' }), 60);
      return;
    }
    if (target === '#catalog') {
      window.location.hash = '#/';
      setRoute({ path: '/', query: new URLSearchParams() });
      setTimeout(() => document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' }), 60);
      return;
    }
    // Anchor on home page (#deal, #testimonials)
    if (parseHash().path !== '/') {
      window.location.hash = '#/';
      setRoute({ path: '/', query: new URLSearchParams() });
      setTimeout(() => document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' }), 90);
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    }
  }, []);

  const handleAdd = (p: Product, el: HTMLElement | null, qty = 1) => {
    flyToCart(el, cartBtnRef());
    addToCart(p.id, qty);
    showToast(`${pickLoc(p.name, lang)} ${t.added_to_cart}`);
  };

  const openProduct = (p: Product | string) => {
    const id = typeof p === 'string' ? p : p.id;
    window.location.hash = `#/product/${id}`;
  };

  // RBAC Route Guarding
  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center pt-24">
          <p className="font-display text-lg font-bold text-ink/60">{t.loading}</p>
        </div>
      );
    }

    const { path, query } = route;

    if (path === '/calculators') {
      return <CalculatorsPage />;
    }

    if (path === '/deals') {
      return <DealsPage onAdd={handleAdd} onOpen={openProduct} />;
    }

    if (path === '/auth') {
      return (
        <AuthPage
          nextPath={query.get('next')}
          onSuccess={(dest) => navigate(dest)}
        />
      );
    }

    if (path === '/client') {
      if (!currentUser) {
        return <AuthPage nextPath="/client" onSuccess={(dest) => navigate(dest)} />;
      }
      return (
        <ClientPanel
          onOpenCart={() => setCartOpen(true)}
          onOpenProduct={(id) => openProduct(id)}
        />
      );
    }

    if (path === '/seller') {
      if (!currentUser) {
        return <AuthPage nextPath="/seller" onSuccess={(dest) => navigate(dest)} />;
      }
      if (
        currentUser.role !== 'seller' &&
        currentUser.role !== 'admin' &&
        currentUser.role !== 'manager' &&
        currentUser.role !== 'boss'
      ) {
        return <UnauthorizedPage onNavigate={navigate} />;
      }
      return <SellerPanel />;
    }

    if (path === '/admin') {
      if (!currentUser) {
        return <AuthPage nextPath="/admin" onSuccess={(dest) => navigate(dest)} />;
      }
      if (currentUser.role !== 'admin' && currentUser.role !== 'manager' && currentUser.role !== 'boss') {
        return <UnauthorizedPage onNavigate={navigate} />;
      }
      return <AdminPanel />;
    }

    if (path === '/manager') {
      if (!currentUser) {
        return <AuthPage nextPath="/manager" onSuccess={(dest) => navigate(dest)} />;
      }
      if (currentUser.role !== 'manager' && currentUser.role !== 'boss') {
        return <UnauthorizedPage onNavigate={navigate} />;
      }
      return <ManagerPanel />;
    }

    if (path === '/boss') {
      if (!currentUser) {
        return <AuthPage nextPath="/boss" onSuccess={(dest) => navigate(dest)} />;
      }
      if (currentUser.role !== 'boss') {
        return <UnauthorizedPage onNavigate={navigate} />;
      }
      return <BossPanel />;
    }

    if (path.startsWith('/product/')) {
      const id = path.replace('/product/', '');
      const prod = products.find((p) => p.id === id);
      if (prod) {
        return (
          <ProductDetail
            product={prod}
            onBack={() => navigate('#catalog')}
            onAdd={handleAdd}
            onOpen={openProduct}
          />
        );
      }
    }

    return (
      <main>
        <Hero onShop={() => navigate('#catalog')} />
        <PerksStrip />
        <SpotlightCards products={products} onAdd={handleAdd} onOpen={openProduct} />
        <NewArrivals onAdd={handleAdd} onOpen={openProduct} />
        <Catalog
          filter={catalogFilter}
          onFilterChange={setCatalogFilter}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onAdd={handleAdd}
          onOpen={openProduct}
        />
        <DealBlock onOpen={openProduct} onShowDeals={() => navigate('#/deals')} />
        <Testimonials />
      </main>
    );
  };

  return (
    <div className="min-h-screen bg-cream">
      <Header
        onOpenCart={() => setCartOpen(true)}
        onNavigate={navigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        currentPath={route.path}
      />

      {renderContent()}

      <Footer onNavigate={navigate} />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        onNavigate={navigate}
      />

      {/* Toast notification */}
      <div
        className={`fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 transition-all duration-300 ${
          toast ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <p className="flex items-center gap-2 rounded-full bg-charcoal px-5 py-3 text-sm font-semibold text-cream shadow-card-hover">
          <span className="grid h-5 w-5 place-items-center rounded-full bg-primary-500 text-[11px] font-bold text-white">
            ✓
          </span>
          {toast}
        </p>
      </div>
    </div>
  );
}
