import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  seedAddresses,
  seedCategories,
  seedOrders,
  seedPayments,
  seedProducts,
  seedSellers,
  seedSettings,
  seedUsers,
} from '@/data/seedData';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  Address,
  CartItem,
  Category,
  LocalizedText,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PlatformSettings,
  Product,
  Seller,
  UserProfile,
  UserRole,
  UserStatus,
} from '@/types/marketplace';

const DB_KEY = 'qb_marketplace_db_v1';
const SESSION_KEY = 'qb_session_user_id_v1';
const CREDS_KEY = 'qb_local_creds_v1';

interface PersistedDB {
  products: Product[];
  categories: Category[];
  sellers: Seller[];
  users: UserProfile[];
  orders: Order[];
  payments: PaymentRecord[];
  addresses: Address[];
  settings: PlatformSettings;
  carts: Record<string, CartItem[]>;
  favorites: Record<string, string[]>;
}

interface CredMap {
  [email: string]: string; // salted SHA-256 hash
}

const defaultDB: PersistedDB = {
  products: seedProducts,
  categories: seedCategories,
  sellers: seedSellers,
  users: seedUsers,
  orders: seedOrders,
  payments: seedPayments,
  addresses: seedAddresses,
  settings: seedSettings,
  carts: {},
  favorites: {
    'usr-client-1': ['prod-cement-m400', 'prod-tool-hammer'],
  },
};

const SPECIAL_GMAIL_ROLES: Record<string, { role: UserRole; label: string }> = {
  'perdropship70@gmail.com': { role: 'boss', label: 'Boss (perdropship70)' },
  'yt_mrx350@gmail.com': { role: 'manager', label: 'Manager (yt_mrx350)' },
  'abduxalilovabduraxmon2@gmail.com': { role: 'admin', label: 'Admin (abduxalilovabduraxmon2)' },
};

const REMOVED_DEMO_CLIENTS = new Set([
  'client@qurilishbozor.uz',
  'dilshod.stroy@gmail.com',
  'stveton@gmail.com',
]);

function ensureSpecialGmailUsers(users: UserProfile[]): UserProfile[] {
  // Remove seeded demo/test clients requested by user
  const next = users.filter((u) => !REMOVED_DEMO_CLIENTS.has(u.email.toLowerCase()));
  Object.entries(SPECIAL_GMAIL_ROLES).forEach(([email, meta]) => {
    const idx = next.findIndex((u) => u.email.toLowerCase() === email);
    if (idx === -1) {
      next.unshift({
        id: `usr-${meta.role}-gmail`,
        email,
        fullName: meta.label,
        phone: '',
        role: meta.role,
        status: 'active',
        authProvider: 'google',
        language: 'uz',
        createdAt: new Date().toISOString(),
      });
    } else if (next[idx].role !== meta.role) {
      next[idx] = { ...next[idx], role: meta.role, status: 'active' };
    }
  });
  return next;
}

function loadDB(): PersistedDB {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) return { ...defaultDB, users: ensureSpecialGmailUsers(seedUsers) };
    const parsed = JSON.parse(raw) as Partial<PersistedDB>;
    return {
      products: parsed.products?.length ? parsed.products : seedProducts,
      categories: parsed.categories?.length ? parsed.categories : seedCategories,
      sellers: parsed.sellers?.length ? parsed.sellers : seedSellers,
      users: ensureSpecialGmailUsers(parsed.users?.length ? parsed.users : seedUsers),
      orders: Array.isArray(parsed.orders) ? parsed.orders : seedOrders,
      payments: Array.isArray(parsed.payments) ? parsed.payments : seedPayments,
      addresses: Array.isArray(parsed.addresses) ? parsed.addresses : seedAddresses,
      settings: parsed.settings
        ? {
            ...seedSettings,
            ...parsed.settings,
            bankAccount: {
              ...seedSettings.bankAccount,
              ...(parsed.settings.bankAccount || {}),
            },
          }
        : seedSettings,
      carts: parsed.carts || {},
      favorites: parsed.favorites || {},
    };
  } catch {
    return { ...defaultDB, users: ensureSpecialGmailUsers(seedUsers) };
  }
}

async function hashPassword(password: string, email: string): Promise<string> {
  const input = `qb-salt:${email.toLowerCase()}:${password}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback if crypto.subtle unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function tashkentDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tashkent',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value || '';
  return `${part('year')}${part('month')}${part('day')}`;
}

function loadCreds(): CredMap {
  try {
    const raw = localStorage.getItem(CREDS_KEY);
    return raw ? (JSON.parse(raw) as CredMap) : {};
  } catch {
    return {};
  }
}

const genId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const STATUS_NOTES: Record<OrderStatus, LocalizedText> = {
  new: { uz: 'Buyurtma yaratildi', ru: 'Заказ создан', en: 'Order placed' },
  confirmed: { uz: 'Buyurtma tasdiqlandi', ru: 'Заказ подтверждён', en: 'Order confirmed' },
  processing: { uz: 'Ombordan tayyorlanmoqda', ru: 'Комплектуется на складе', en: 'Preparing at warehouse' },
  shipped: { uz: 'Yetkazib berishga chiqarildi', ru: 'Передан в доставку', en: 'Shipped out for delivery' },
  delivered: { uz: 'Muvaffaqiyatli yetkazib berildi', ru: 'Успешно доставлен', en: 'Delivered successfully' },
  cancelled: { uz: 'Buyurtma bekor qilindi', ru: 'Заказ отменён', en: 'Order cancelled' },
};

export interface AuthResult {
  ok: boolean;
  errorKey?: 'auth_err_invalid' | 'auth_err_exists' | 'auth_err_pwd_len' | 'auth_err_suspended' | 'auth_err_fields';
  message?: string;
  requiresEmailConfirmation?: boolean;
}

export interface PlaceOrderInput {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  region: string;
  address: string;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  notes?: string;
}

export interface MarketplaceContextValue {
  backendMode: 'supabase' | 'local';
  loading: boolean;
  // Data
  products: Product[];
  categories: Category[];
  sellers: Seller[];
  users: UserProfile[];
  orders: Order[];
  payments: PaymentRecord[];
  addresses: Address[];
  settings: PlatformSettings;
  // Auth
  currentUser: UserProfile | null;
  loginWithEmail: (email: string, password: string) => Promise<AuthResult>;
  registerWithEmail: (fullName: string, email: string, password: string, phone?: string) => Promise<AuthResult>;
  loginWithGoogle: (mockEmail?: string, mockName?: string) => Promise<AuthResult>;
  logout: () => Promise<void>;
  quickSwitchRole: (role: UserRole) => void;
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'language' | 'avatarUrl'>>) => void;
  // Cart & Favorites
  cart: CartItem[];
  cartCount: number;
  favorites: string[];
  addToCart: (productId: string, qty?: number) => void;
  changeCartQty: (productId: string, delta: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => boolean;
  // Orders
  placeOrder: (input: PlaceOrderInput) => { ok: boolean; order?: Order; error?: string };
  updateOrderStatus: (orderId: string, status: OrderStatus, note?: string) => void;
  cancelOwnOrder: (orderId: string) => boolean;
  // Addresses
  addAddress: (addr: Omit<Address, 'id' | 'userId'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  // Admin CRUD
  addProduct: (p: Omit<Product, 'id' | 'addedAt' | 'sales' | 'views' | 'rating' | 'reviews'>) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  incrementProductViews: (id: string) => void;
  addCategory: (c: Category) => void;
  updateCategory: (slug: string, patch: Partial<Category>) => void;
  deleteCategory: (slug: string) => void;
  addSeller: (s: Omit<Seller, 'id' | 'createdAt' | 'rating'>) => void;
  updateSeller: (id: string, patch: Partial<Seller>) => void;
  deleteSeller: (id: string) => void;
  updatePaymentStatus: (paymentId: string, status: PaymentStatus) => void;
  updateSettings: (patch: Partial<PlatformSettings>) => void;
  // User / Manager / Boss Management
  updateUserStatus: (userId: string, status: UserStatus) => void;
  updateUserRole: (userId: string, role: UserRole) => { ok: boolean; errorKey?: string };
  upsertStaffGmail: (input: {
    email: string;
    fullName?: string;
    phone?: string;
    role: UserRole;
  }) => { ok: boolean; created: boolean; errorKey?: string };
  // Toast
  toast: string | null;
  showToast: (msg: string) => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<PersistedDB>(() => loadDB());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem(SESSION_KEY));
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [toast, setToast] = useState<string | null>(null);

  // Persist DB on change
  useEffect(() => {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // Storage quota fallback silently ignored
    }
  }, [db]);

  // Persist active session id
  useEffect(() => {
    if (currentUserId) localStorage.setItem(SESSION_KEY, currentUserId);
    else localStorage.removeItem(SESSION_KEY);
  }, [currentUserId]);

  // Sync Supabase auth session when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const u = data.session?.user;
      if (u) {
        const mapped: UserProfile = {
          id: u.id,
          email: u.email || '',
          fullName: (u.user_metadata?.full_name || u.user_metadata?.name || u.email?.split('@')[0] || 'User') as string,
          phone: (u.user_metadata?.phone || '') as string,
          role: 'client',
          status: 'active',
          avatarUrl: u.user_metadata?.avatar_url as string | undefined,
          authProvider: u.app_metadata?.provider === 'google' ? 'google' : 'email',
          language: 'uz',
          createdAt: u.created_at,
        };
        // Pull role from profiles table if exists
        supabase
          ?.from('profiles')
          .select('*')
          .eq('id', u.id)
          .maybeSingle()
          .then(({ data: profile }) => {
            if (!mounted) return;
            const emailLower = (u.email || '').toLowerCase();
            const specialRole = SPECIAL_GMAIL_ROLES[emailLower]?.role;
            const finalProfile: UserProfile = profile
              ? {
                  ...mapped,
                  fullName: profile.full_name || mapped.fullName,
                  phone: profile.phone || mapped.phone,
                  role: specialRole || profile.role || 'client',
                  status: profile.status || 'active',
                  language: profile.language || 'uz',
                }
              : { ...mapped, role: specialRole || mapped.role };
            setDb((prev) => {
              const exists = prev.users.some((x) => x.id === finalProfile.id);
              return {
                ...prev,
                users: exists
                  ? prev.users.map((x) => (x.id === finalProfile.id ? finalProfile : x))
                  : [finalProfile, ...prev.users],
              };
            });
            setCurrentUserId(finalProfile.id);
            setLoading(false);
          });
      } else {
        setLoading(false);
      }
    });

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setCurrentUserId(null);
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) || null,
    [db.users, currentUserId]
  );

  const actorKey = currentUser?.id || 'guest';

  const cart = useMemo(() => db.carts[actorKey] || [], [db.carts, actorKey]);
  const favorites = useMemo(() => db.favorites[actorKey] || [], [db.favorites, actorKey]);
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const mergeGuestStateIntoUser = useCallback((userId: string) => {
    setDb((prev) => {
      const guestCart = prev.carts['guest'] || [];
      const guestFavs = prev.favorites['guest'] || [];
      if (guestCart.length === 0 && guestFavs.length === 0) return prev;
      const userCart = [...(prev.carts[userId] || [])];
      guestCart.forEach((gi) => {
        const idx = userCart.findIndex((ui) => ui.productId === gi.productId);
        if (idx >= 0) userCart[idx] = { ...userCart[idx], quantity: userCart[idx].quantity + gi.quantity };
        else userCart.push(gi);
      });
      const mergedFavs = Array.from(new Set([...(prev.favorites[userId] || []), ...guestFavs]));
      return {
        ...prev,
        carts: { ...prev.carts, [userId]: userCart, guest: [] },
        favorites: { ...prev.favorites, [userId]: mergedFavs, guest: [] },
      };
    });
  }, []);

  const loginWithEmail = useCallback(
    async (emailRaw: string, password: string): Promise<AuthResult> => {
      const email = emailRaw.trim().toLowerCase();
      if (!email || !password) return { ok: false, errorKey: 'auth_err_fields' };

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.user) return { ok: false, errorKey: 'auth_err_invalid', message: error?.message };
        setCurrentUserId(data.user.id);
        mergeGuestStateIntoUser(data.user.id);
        return { ok: true };
      }

      const user = db.users.find((u) => u.email.toLowerCase() === email);
      if (!user) return { ok: false, errorKey: 'auth_err_invalid' };
      if (user.status === 'suspended') return { ok: false, errorKey: 'auth_err_suspended' };

      const creds = loadCreds();
      const hashed = await hashPassword(password, email);
      if (!creds[email] || creds[email] !== hashed) {
        return { ok: false, errorKey: 'auth_err_invalid' };
      }

      setCurrentUserId(user.id);
      mergeGuestStateIntoUser(user.id);
      return { ok: true };
    },
    [db.users, mergeGuestStateIntoUser]
  );

  const registerWithEmail = useCallback(
    async (fullName: string, emailRaw: string, password: string, phone = ''): Promise<AuthResult> => {
      const email = emailRaw.trim().toLowerCase();
      if (!fullName.trim() || !email || !password) return { ok: false, errorKey: 'auth_err_fields' };
      if (password.length < 6) return { ok: false, errorKey: 'auth_err_pwd_len' };

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName.trim(), phone: phone.trim() },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) return { ok: false, errorKey: 'auth_err_exists', message: error.message };
        if (!data.user) return { ok: false, errorKey: 'auth_err_fields' };
        if (!data.session) return { ok: true, requiresEmailConfirmation: true };
        if (data.user) {
          setCurrentUserId(data.user.id);
          mergeGuestStateIntoUser(data.user.id);
        }
        return { ok: true };
      }

      if (db.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, errorKey: 'auth_err_exists' };
      }

      const newUser: UserProfile = {
        id: genId('usr'),
        email,
        fullName: fullName.trim(),
        phone: phone.trim(),
        role: SPECIAL_GMAIL_ROLES[email]?.role || (db.users.length === 0 ? 'boss' : 'client'),
        status: 'active',
        authProvider: 'email',
        language: 'uz',
        createdAt: new Date().toISOString(),
      };

      const hashed = await hashPassword(password, email);
      const creds = loadCreds();
      creds[email] = hashed;
      localStorage.setItem(CREDS_KEY, JSON.stringify(creds));

      setDb((prev) => ({ ...prev, users: [newUser, ...prev.users] }));
      setCurrentUserId(newUser.id);
      mergeGuestStateIntoUser(newUser.id);
      return { ok: true };
    },
    [db.users, mergeGuestStateIntoUser]
  );

  const loginWithGoogle = useCallback(
    async (mockEmail?: string, mockName?: string): Promise<AuthResult> => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin },
        });
        if (error) return { ok: false, message: error.message };
        return { ok: true };
      }

      // Local persistent Google sign-in simulation for testing without live OAuth secrets
      const email = (mockEmail || 'google.user@gmail.com').trim().toLowerCase();
      const existing = db.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        if (existing.status === 'suspended') return { ok: false, errorKey: 'auth_err_suspended' };
        setCurrentUserId(existing.id);
        mergeGuestStateIntoUser(existing.id);
        return { ok: true };
      }

      const newUser: UserProfile = {
        id: genId('usr-g'),
        email,
        fullName: mockName?.trim() || SPECIAL_GMAIL_ROLES[email]?.label || email.split('@')[0],
        phone: '',
        role: SPECIAL_GMAIL_ROLES[email]?.role || 'client',
        status: 'active',
        authProvider: 'google',
        language: 'uz',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, users: [newUser, ...prev.users] }));
      setCurrentUserId(newUser.id);
      mergeGuestStateIntoUser(newUser.id);
      return { ok: true };
    },
    [db.users, mergeGuestStateIntoUser]
  );

  const logout = useCallback(async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setCurrentUserId(null);
  }, []);

  const quickSwitchRole = useCallback(
    (role: UserRole) => {
      const target = db.users.find((u) => u.role === role && u.status === 'active');
      if (target) {
        setCurrentUserId(target.id);
        mergeGuestStateIntoUser(target.id);
      }
    },
    [db.users, mergeGuestStateIntoUser]
  );

  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'language' | 'avatarUrl'>>) => {
      if (!currentUserId) return;
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u)),
      }));
    },
    [currentUserId]
  );

  // Cart & Favorites
  const addToCart = useCallback(
    (productId: string, qty = 1) => {
      setDb((prev) => {
        const product = prev.products.find((p) => p.id === productId);
        if (!product || product.stock <= 0) return prev;
        const list = [...(prev.carts[actorKey] || [])];
        const idx = list.findIndex((i) => i.productId === productId);
        if (idx >= 0) {
          list[idx] = {
            ...list[idx],
            quantity: Math.min(product.stock, list[idx].quantity + qty),
          };
        } else {
          list.push({ productId, quantity: Math.min(product.stock, qty) });
        }
        return { ...prev, carts: { ...prev.carts, [actorKey]: list } };
      });
    },
    [actorKey]
  );

  const changeCartQty = useCallback(
    (productId: string, delta: number) => {
      setDb((prev) => {
        const product = prev.products.find((p) => p.id === productId);
        const maxStock = product ? product.stock : 9999;
        const list = (prev.carts[actorKey] || [])
          .map((i) =>
            i.productId === productId
              ? { ...i, quantity: Math.min(maxStock, Math.max(0, i.quantity + delta)) }
              : i
          )
          .filter((i) => i.quantity > 0);
        return { ...prev, carts: { ...prev.carts, [actorKey]: list } };
      });
    },
    [actorKey]
  );

  const removeFromCart = useCallback(
    (productId: string) => {
      setDb((prev) => ({
        ...prev,
        carts: {
          ...prev.carts,
          [actorKey]: (prev.carts[actorKey] || []).filter((i) => i.productId !== productId),
        },
      }));
    },
    [actorKey]
  );

  const clearCart = useCallback(() => {
    setDb((prev) => ({ ...prev, carts: { ...prev.carts, [actorKey]: [] } }));
  }, [actorKey]);

  const toggleFavorite = useCallback(
    (productId: string): boolean => {
      let added = false;
      setDb((prev) => {
        const list = prev.favorites[actorKey] || [];
        if (list.includes(productId)) {
          added = false;
          return {
            ...prev,
            favorites: { ...prev.favorites, [actorKey]: list.filter((id) => id !== productId) },
          };
        }
        added = true;
        return {
          ...prev,
          favorites: { ...prev.favorites, [actorKey]: [...list, productId] },
        };
      });
      return added;
    },
    [actorKey]
  );

  // Orders
  const placeOrder = useCallback(
    (input: PlaceOrderInput): { ok: boolean; order?: Order; error?: string } => {
      const items = (db.carts[actorKey] || [])
        .map((ci) => {
          const p = db.products.find((prod) => prod.id === ci.productId);
          if (!p) return null;
          return {
            productId: p.id,
            sellerId: p.sellerId,
            name: p.name,
            unit: p.unit,
            price: p.price,
            quantity: ci.quantity,
            image: p.images[0] || '',
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x));

      if (items.length === 0) return { ok: false, error: 'Cart is empty' };

      const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
      const code = input.promoCode?.trim().toUpperCase();
      const promo = code ? db.settings.promoCodes.find((p) => p.active && p.code.toUpperCase() === code) : undefined;
      const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
      const afterDiscount = subtotal - discount;
      const deliveryFee =
        afterDiscount >= db.settings.freeDeliveryThreshold ? 0 : db.settings.standardDeliveryFee;

      // Multi-seller commission breakdown
      const bySeller = new Map<string, number>();
      let commissionTotal = 0;
      items.forEach((it) => {
        const line = it.price * it.quantity;
        bySeller.set(it.sellerId, (bySeller.get(it.sellerId) || 0) + line);
        const seller = db.sellers.find((s) => s.id === it.sellerId);
        const rate = seller ? seller.commissionRate : db.settings.defaultCommissionRate;
        commissionTotal += Math.round((line * rate) / 100);
      });

      const orderId = genId('ord');
      const ts = new Date().toISOString();
      const dateKey = tashkentDateKey(ts);
      const dailyOrderCount = db.orders.filter((order) => tashkentDateKey(order.createdAt) === dateKey).length;
      const orderNumber = `QB-${dateKey}-${String(dailyOrderCount + 1).padStart(4, '0')}`;
      const newOrder: Order = {
        id: orderId,
        orderNumber,
        userId: currentUser?.id || 'guest',
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        customerEmail: input.customerEmail.trim(),
        region: input.region,
        address: input.address.trim(),
        items,
        subtotal,
        discount,
        deliveryFee,
        commissionTotal,
        total: afterDiscount + deliveryFee,
        promoCode: promo?.code,
        status: 'new',
        paymentMethod: input.paymentMethod,
        paymentStatus: 'pending',
        trackingEvents: [
          { status: 'new', note: STATUS_NOTES.new, timestamp: ts },
        ],
        notes: input.notes?.trim() || '',
        createdAt: ts,
        updatedAt: ts,
      };

      const newPayments: PaymentRecord[] = Array.from(bySeller.entries()).map(([sellerId, amt], idx) => {
        const seller = db.sellers.find((s) => s.id === sellerId);
        const rate = seller ? seller.commissionRate : db.settings.defaultCommissionRate;
        return {
          id: genId('pay'),
          orderId,
          orderNumber,
          userId: currentUser?.id || 'guest',
          sellerId,
          amount: amt,
          commissionAmount: Math.round((amt * rate) / 100),
          method: input.paymentMethod,
          status: 'pending',
          reference: `${input.paymentMethod.toUpperCase()}-${Date.now().toString().slice(-5)}-${idx + 1}`,
          createdAt: ts,
        };
      });

      setDb((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        payments: [...newPayments, ...prev.payments],
        products: prev.products.map((p) => {
          const ordered = items.find((i) => i.productId === p.id);
          if (!ordered) return p;
          return {
            ...p,
            stock: Math.max(0, p.stock - ordered.quantity),
            sales: p.sales + ordered.quantity,
          };
        }),
        carts: { ...prev.carts, [actorKey]: [] },
      }));

      return { ok: true, order: newOrder };
    },
    [db.carts, db.products, db.settings, db.sellers, db.orders, actorKey, currentUser]
  );

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus, note?: string) => {
    const ts = new Date().toISOString();
    setDb((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => {
        if (o.id !== orderId) return o;
        const eventNote: LocalizedText = note?.trim()
          ? { uz: note.trim(), ru: note.trim(), en: note.trim() }
          : STATUS_NOTES[status];
        return {
          ...o,
          status,
          updatedAt: ts,
          trackingEvents: [...o.trackingEvents, { status, note: eventNote, timestamp: ts }],
        };
      }),
    }));
  }, []);

  const cancelOwnOrder = useCallback(
    (orderId: string): boolean => {
      const order = db.orders.find((o) => o.id === orderId);
      if (!order || order.userId !== currentUser?.id || order.status !== 'new') return false;
      updateOrderStatus(orderId, 'cancelled');
      return true;
    },
    [db.orders, currentUser, updateOrderStatus]
  );

  // Addresses
  const addAddress = useCallback(
    (addr: Omit<Address, 'id' | 'userId'>) => {
      if (!currentUser) return;
      const newAddr: Address = { ...addr, id: genId('addr'), userId: currentUser.id };
      setDb((prev) => ({
        ...prev,
        addresses: [
          newAddr,
          ...prev.addresses.map((a) =>
            addr.isDefault && a.userId === currentUser.id ? { ...a, isDefault: false } : a
          ),
        ],
      }));
    },
    [currentUser]
  );

  const deleteAddress = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }));
  }, []);

  const setDefaultAddress = useCallback(
    (id: string) => {
      if (!currentUser) return;
      setDb((prev) => ({
        ...prev,
        addresses: prev.addresses.map((a) =>
          a.userId === currentUser.id ? { ...a, isDefault: a.id === id } : a
        ),
      }));
    },
    [currentUser]
  );

  // Admin CRUD
  const addProduct = useCallback(
    (p: Omit<Product, 'id' | 'addedAt' | 'sales' | 'views' | 'rating' | 'reviews'>): Product => {
      const created: Product = {
        ...p,
        id: genId('prod'),
        rating: 5.0,
        reviews: 0,
        sales: 0,
        views: 1,
        addedAt: Date.now(),
      };
      setDb((prev) => ({ ...prev, products: [created, ...prev.products] }));
      return created;
    },
    []
  );

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
    }));
  }, []);

  const incrementProductViews = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, views: p.views + 1 } : p)),
    }));
  }, []);

  const addCategory = useCallback((c: Category) => {
    setDb((prev) => {
      if (prev.categories.some((x) => x.slug === c.slug)) return prev;
      return { ...prev, categories: [...prev.categories, c] };
    });
  }, []);

  const updateCategory = useCallback((slug: string, patch: Partial<Category>) => {
    setDb((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.slug === slug ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCategory = useCallback((slug: string) => {
    setDb((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.slug !== slug),
    }));
  }, []);

  const addSeller = useCallback((s: Omit<Seller, 'id' | 'createdAt' | 'rating'>) => {
    const created: Seller = {
      ...s,
      id: genId('sel'),
      rating: 4.8,
      createdAt: new Date().toISOString(),
    };
    setDb((prev) => ({ ...prev, sellers: [created, ...prev.sellers] }));
  }, []);

  const updateSeller = useCallback((id: string, patch: Partial<Seller>) => {
    setDb((prev) => ({
      ...prev,
      sellers: prev.sellers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const deleteSeller = useCallback((id: string) => {
    setDb((prev) => ({ ...prev, sellers: prev.sellers.filter((s) => s.id !== id) }));
  }, []);

  const updatePaymentStatus = useCallback((paymentId: string, status: PaymentStatus) => {
    setDb((prev) => ({
      ...prev,
      payments: prev.payments.map((p) => (p.id === paymentId ? { ...p, status } : p)),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<PlatformSettings>) => {
    setDb((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  }, []);

  const updateUserStatus = useCallback((userId: string, status: UserStatus) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === userId ? { ...u, status } : u)),
    }));
  }, []);

  const updateUserRole = useCallback(
    (userId: string, role: UserRole): { ok: boolean; errorKey?: string } => {
      const target = db.users.find((u) => u.id === userId);
      if (!target) return { ok: false };
      if (target.role === 'boss' && role !== 'boss') {
        const bossCount = db.users.filter((u) => u.role === 'boss').length;
        if (bossCount <= 1) return { ok: false, errorKey: 'bs_last_boss_err' };
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === userId ? { ...u, role } : u)),
      }));
      return { ok: true };
    },
    [db.users]
  );

  const upsertStaffGmail = useCallback(
    (input: {
      email: string;
      fullName?: string;
      phone?: string;
      role: UserRole;
    }): { ok: boolean; created: boolean; errorKey?: string } => {
      const email = input.email.trim().toLowerCase();
      if (!email || !email.includes('@')) {
        return { ok: false, created: false, errorKey: 'gm_invalid' };
      }

      const existing = db.users.find((u) => u.email.toLowerCase() === email);
      if (existing) {
        // Protect the last boss
        if (existing.role === 'boss' && input.role !== 'boss') {
          const bossCount = db.users.filter((u) => u.role === 'boss').length;
          if (bossCount <= 1) return { ok: false, created: false, errorKey: 'bs_last_boss_err' };
        }
        setDb((prev) => ({
          ...prev,
          users: prev.users.map((u) =>
            u.id === existing.id
              ? {
                  ...u,
                  role: input.role,
                  status: 'active',
                  fullName: input.fullName?.trim() || u.fullName,
                  phone: input.phone?.trim() || u.phone,
                }
              : u
          ),
        }));
        return { ok: true, created: false };
      }

      const newUser: UserProfile = {
        id: genId(`usr-${input.role}`),
        email,
        fullName: input.fullName?.trim() || email.split('@')[0],
        phone: input.phone?.trim() || '',
        role: input.role,
        status: 'active',
        authProvider: 'google',
        language: 'uz',
        createdAt: new Date().toISOString(),
      };
      setDb((prev) => ({ ...prev, users: [newUser, ...prev.users] }));
      return { ok: true, created: true };
    },
    [db.users]
  );

  const value: MarketplaceContextValue = {
    backendMode: isSupabaseConfigured ? 'supabase' : 'local',
    loading,
    products: db.products,
    categories: db.categories,
    sellers: db.sellers,
    users: db.users,
    orders: db.orders,
    payments: db.payments,
    addresses: db.addresses,
    settings: db.settings,
    currentUser,
    loginWithEmail,
    registerWithEmail,
    loginWithGoogle,
    logout,
    quickSwitchRole,
    updateProfile,
    cart,
    cartCount,
    favorites,
    addToCart,
    changeCartQty,
    removeFromCart,
    clearCart,
    toggleFavorite,
    placeOrder,
    updateOrderStatus,
    cancelOwnOrder,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    addProduct,
    updateProduct,
    deleteProduct,
    incrementProductViews,
    addCategory,
    updateCategory,
    deleteCategory,
    addSeller,
    updateSeller,
    deleteSeller,
    updatePaymentStatus,
    updateSettings,
    updateUserStatus,
    updateUserRole,
    upsertStaffGmail,
    toast,
    showToast,
  };

  return <MarketplaceContext.Provider value={value}>{children}</MarketplaceContext.Provider>;
}

export function useMarketplace() {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) throw new Error('useMarketplace must be used inside MarketplaceProvider');
  return ctx;
}
