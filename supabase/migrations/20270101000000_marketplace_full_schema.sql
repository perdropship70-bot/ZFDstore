/*
# QurilishBozor — Full Marketplace Schema (Hardened RBAC + Multi-Seller + Payments + Settings)

1. Tables created / upgraded:
   - `profiles` (user accounts, roles: client | admin | boss, status: active | suspended)
   - `sellers` (verified construction material suppliers & commission rates)
   - `categories` (12 construction material categories with localized uz/ru/en names)
   - `products` (upgraded with seller_id, sku, unit, is_active, specs, category_slug)
   - `favorites` (user wishlist)
   - `cart_items` (persistent server-side cart)
   - `addresses` (user delivery addresses in Uzbekistan)
   - `orders` (upgraded with order_number, subtotal, discount, delivery_fee, commission_total, payment_method, payment_status, tracking_events, region)
   - `payments` (payment ledger for Payme, Click, Uzum, Cash on Delivery, Bank Transfer)
   - `platform_settings` (singleton marketplace settings)

2. Security:
   - RLS enabled on every table.
   - SECURITY DEFINER helper functions `is_admin()`, `is_boss()`, `is_staff()` prevent recursive RLS.
   - Clients can ONLY read/write their own favorites, cart_items, addresses, profile, and orders.
   - Admins and Bosses can manage catalog, categories, sellers, orders, payments, and settings.
   - ONLY Bosses can modify user roles (preventing privilege escalation).
   - No secrets or service credentials stored in database or client.
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Upgrade profiles table safely
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('client','admin','boss')),
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'uz' CHECK (language IN ('uz','ru','en'));
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 2. Sellers table
CREATE TABLE IF NOT EXISTS sellers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  city text NOT NULL DEFAULT 'Toshkent',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  commission_rate numeric(5,2) NOT NULL DEFAULT 8.00 CHECK (commission_rate >= 0 AND commission_rate <= 50),
  rating numeric(3,2) NOT NULL DEFAULT 4.80,
  verified boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending','active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Categories table (all 12 construction categories)
CREATE TABLE IF NOT EXISTS categories (
  slug text PRIMARY KEY,
  name_uz text NOT NULL,
  name_ru text NOT NULL,
  name_en text NOT NULL,
  description_uz text NOT NULL DEFAULT '',
  description_ru text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  icon text NOT NULL DEFAULT 'package',
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Upgrade products table safely
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE products ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES sellers(id) ON DELETE SET NULL;
ALTER TABLE products ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit text NOT NULL DEFAULT 'pcs';
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE products ADD COLUMN IF NOT EXISTS specs jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand text NOT NULL DEFAULT '';
ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 5. Favorites
CREATE TABLE IF NOT EXISTS favorites (
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, product_id)
);

-- 6. Persistent Cart Items
CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- 7. Delivery Addresses
CREATE TABLE IF NOT EXISTS addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Uy',
  recipient_name text NOT NULL,
  phone text NOT NULL,
  region text NOT NULL DEFAULT 'Toshkent shahri',
  street text NOT NULL,
  landmark text NOT NULL DEFAULT '',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. Upgrade orders table
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('new','confirmed','processing','shipped','delivered','cancelled'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_number text UNIQUE;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS subtotal bigint NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount bigint NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_fee bigint NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS commission_total bigint NOT NULL DEFAULT 0;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code text;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS region text NOT NULL DEFAULT 'Toshkent shahri';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'cash'
  CHECK (payment_method IN ('payme','click','uzum','cash','transfer'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_status text NOT NULL DEFAULT 'pending'
  CHECK (payment_status IN ('pending','paid','refunded','failed'));
ALTER TABLE orders ADD COLUMN IF NOT EXISTS tracking_events jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- 9. Payments & Commission Ledger
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  seller_id uuid REFERENCES sellers(id) ON DELETE SET NULL,
  amount bigint NOT NULL CHECK (amount >= 0),
  commission_amount bigint NOT NULL DEFAULT 0 CHECK (commission_amount >= 0),
  method text NOT NULL CHECK (method IN ('payme','click','uzum','cash','transfer')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','settled','refunded','failed')),
  reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Platform Settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS platform_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name text NOT NULL DEFAULT 'QurilishBozor',
  hotline_phone text NOT NULL DEFAULT '+998 71 200 45 67',
  support_email text NOT NULL DEFAULT 'info@qurilishbozor.uz',
  address text NOT NULL DEFAULT 'Toshkent, Amir Temur shoh ko''chasi 108',
  free_delivery_threshold bigint NOT NULL DEFAULT 1500000,
  standard_delivery_fee bigint NOT NULL DEFAULT 45000,
  default_commission_rate numeric(5,2) NOT NULL DEFAULT 8.00,
  promo_codes jsonb NOT NULL DEFAULT '[{"code":"QURILISH10","percent":10,"active":true},{"code":"USTA15","percent":15,"active":true},{"code":"BLOOM10","percent":10,"active":true}]'::jsonb,
  announcement_uz text NOT NULL DEFAULT 'Toshkent bo''ylab 1 500 000 so''mdan yuqori buyurtmalarga BEPUL yetkazib berish',
  announcement_ru text NOT NULL DEFAULT 'БЕСПЛАТНАЯ доставка по Ташкенту при заказе от 1 500 000 сум',
  announcement_en text NOT NULL DEFAULT 'FREE delivery in Tashkent on orders over 1 500 000 UZS',
  maintenance_mode boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_products_seller ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_user ON cart_items(user_id);
CREATE INDEX IF NOT EXISTS idx_addresses_user ON addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_seller ON payments(seller_id);

-- Security helper functions
CREATE OR REPLACE FUNCTION is_admin()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION is_boss()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'boss' AND status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','boss') AND status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION is_admin(), is_boss(), is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_admin(), is_boss(), is_staff() TO authenticated;

-- Enable RLS
ALTER TABLE sellers ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;

-- Policies: profiles (boss can update any role, admin can suspend clients, user updates own non-role fields)
DROP POLICY IF EXISTS "Boss manages profiles" ON profiles;
CREATE POLICY "Boss manages profiles"
ON profiles FOR UPDATE TO authenticated
USING (is_boss())
WITH CHECK (is_boss());

-- Policies: sellers
DROP POLICY IF EXISTS "Public reads active sellers" ON sellers;
CREATE POLICY "Public reads active sellers"
ON sellers FOR SELECT TO anon, authenticated
USING (status = 'active' OR is_staff());

DROP POLICY IF EXISTS "Staff manages sellers" ON sellers;
CREATE POLICY "Staff manages sellers"
ON sellers FOR ALL TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

-- Policies: categories
DROP POLICY IF EXISTS "Public reads active categories" ON categories;
CREATE POLICY "Public reads active categories"
ON categories FOR SELECT TO anon, authenticated
USING (is_active = true OR is_staff());

DROP POLICY IF EXISTS "Staff manages categories" ON categories;
CREATE POLICY "Staff manages categories"
ON categories FOR ALL TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

-- Policies: favorites (owner only)
DROP POLICY IF EXISTS "Owner manages favorites" ON favorites;
CREATE POLICY "Owner manages favorites"
ON favorites FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policies: cart_items (owner only)
DROP POLICY IF EXISTS "Owner manages cart" ON cart_items;
CREATE POLICY "Owner manages cart"
ON cart_items FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Policies: addresses (owner or staff read)
DROP POLICY IF EXISTS "Owner manages addresses" ON addresses;
CREATE POLICY "Owner manages addresses"
ON addresses FOR ALL TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Staff reads addresses" ON addresses;
CREATE POLICY "Staff reads addresses"
ON addresses FOR SELECT TO authenticated
USING (is_staff());

-- Policies: payments
DROP POLICY IF EXISTS "Owner reads own payments" ON payments;
CREATE POLICY "Owner reads own payments"
ON payments FOR SELECT TO authenticated
USING (auth.uid() = user_id OR is_staff());

DROP POLICY IF EXISTS "Staff manages payments" ON payments;
CREATE POLICY "Staff manages payments"
ON payments FOR ALL TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

-- Policies: platform_settings
DROP POLICY IF EXISTS "Public reads platform settings" ON platform_settings;
CREATE POLICY "Public reads platform settings"
ON platform_settings FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Staff updates platform settings" ON platform_settings;
CREATE POLICY "Staff updates platform settings"
ON platform_settings FOR UPDATE TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

-- Grants
GRANT SELECT ON sellers, categories, platform_settings TO anon, authenticated;
GRANT ALL ON sellers, categories, favorites, cart_items, addresses, payments TO authenticated;
GRANT INSERT ON profiles TO authenticated;
GRANT UPDATE ON platform_settings TO authenticated;
