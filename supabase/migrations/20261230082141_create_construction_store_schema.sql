/*
# Qurilish Do'koni — core schema (products, orders, profiles)

1. New Tables
- `profiles` — one row per registered user, linked to auth.users.
  - `id` (uuid, PK, matches auth.users id)
  - `email` (text, not null)
  - `full_name` (text)
  - `role` (text: 'client' | 'admin' | 'boss', default 'client')
  - `phone` (text)
  - `created_at` (timestamptz)
- `products` — construction store catalog.
  - `id` (uuid, PK)
  - `name_uz`, `name_ru`, `name_en`, `name_tr` (text, localized names)
  - `description_uz`, `description_ru`, `description_en`, `description_tr` (text)
  - `category` (text: 'materials' | 'tools' | 'finishing' | 'equipment')
  - `price` (bigint, UZS so'm)
  - `old_price` (bigint, nullable, UZS)
  - `image` (text URL), `images` (jsonb array of URLs)
  - `stock` (integer), `rating` (numeric), `reviews` (integer)
  - `sales` (integer, default 0), `views` (integer, default 0)
  - `badge` (text, nullable)
  - `created_at` (timestamptz) — used for "just landed" spotlight
- `orders` — customer orders.
  - `id` (uuid, PK)
  - `user_id` (uuid, NOT NULL, DEFAULT auth.uid(), FK -> auth.users CASCADE)
  - `items` (jsonb: array of {product_id, name, price, quantity})
  - `total` (bigint, UZS)
  - `status` (text: 'new' | 'processing' | 'shipped' | 'delivered' | 'cancelled', default 'new')
  - `customer_name`, `customer_phone`, `address` (text)
  - `created_at` (timestamptz)

2. Security
- RLS enabled on all three tables.
- `products`: public read (catalog is open), write only for admin/boss (checked via profiles.role through a SECURITY DEFINER helper `is_staff()`).
- `profiles`: each user reads/updates own row; admin/boss can read all (for panels).
- `orders`: user reads/inserts own rows; admin/boss read all and update status.
- Grants: SELECT on products to anon+authenticated; CRUD on orders to authenticated; SELECT/UPDATE on profiles to authenticated.
- `is_staff()` is SECURITY DEFINER to avoid recursive RLS on profiles.
- First registered user becomes boss via a trigger on profiles insert when no profiles exist yet.

3. Notes
- Prices are integers in UZS (so'm).
- Localized columns follow the 4-language UI (uz, ru, en, tr).
- No destructive operations; safe to re-run.
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text,
  role text NOT NULL DEFAULT 'client' CHECK (role IN ('client','admin','boss')),
  phone text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_uz text NOT NULL,
  name_ru text NOT NULL,
  name_en text NOT NULL,
  name_tr text NOT NULL,
  description_uz text NOT NULL DEFAULT '',
  description_ru text NOT NULL DEFAULT '',
  description_en text NOT NULL DEFAULT '',
  description_tr text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('materials','tools','finishing','equipment')),
  price bigint NOT NULL,
  old_price bigint,
  image text NOT NULL DEFAULT '',
  images jsonb NOT NULL DEFAULT '[]'::jsonb,
  stock integer NOT NULL DEFAULT 0,
  rating numeric NOT NULL DEFAULT 5.0,
  reviews integer NOT NULL DEFAULT 0,
  sales integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  badge text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  total bigint NOT NULL,
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new','processing','shipped','delivered','cancelled')),
  customer_name text NOT NULL DEFAULT '',
  customer_phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- helper: staff check (avoids recursive RLS)
CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role IN ('admin','boss')
  );
$$;

REVOKE EXECUTE ON FUNCTION is_staff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_staff() TO authenticated;

-- first registered user becomes boss
CREATE OR REPLACE FUNCTION set_first_user_boss()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM profiles) THEN
    NEW.role := 'boss';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_first_user_boss ON profiles;
CREATE TRIGGER trg_first_user_boss
BEFORE INSERT ON profiles
FOR EACH ROW
WHEN (NEW.role = 'client')
EXECUTE FUNCTION set_first_user_boss();

-- profiles policies
DROP POLICY IF EXISTS "Users read own profile" ON profiles;
CREATE POLICY "Users read own profile"
ON profiles FOR SELECT
TO authenticated
USING (auth.uid() = id OR is_staff());

DROP POLICY IF EXISTS "Users insert own profile" ON profiles;
CREATE POLICY "Users insert own profile"
ON profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users update own profile" ON profiles;
CREATE POLICY "Users update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id AND role = (SELECT p.role FROM profiles p WHERE p.id = auth.uid()));

-- products: public catalog read, staff write
DROP POLICY IF EXISTS "Catalog is public" ON products;
CREATE POLICY "Catalog is public"
ON products FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Staff insert products" ON products;
CREATE POLICY "Staff insert products"
ON products FOR INSERT
TO authenticated
WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Staff update products" ON products;
CREATE POLICY "Staff update products"
ON products FOR UPDATE
TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Staff delete products" ON products;
CREATE POLICY "Staff delete products"
ON products FOR DELETE
TO authenticated
USING (is_staff());

-- orders: owner access, staff manage
DROP POLICY IF EXISTS "Users read own orders" ON orders;
CREATE POLICY "Users read own orders"
ON orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR is_staff());

DROP POLICY IF EXISTS "Users create own orders" ON orders;
CREATE POLICY "Users create own orders"
ON orders FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users cancel own orders" ON orders;
CREATE POLICY "Users cancel own orders"
ON orders FOR UPDATE
TO authenticated
USING (auth.uid() = user_id AND status = 'new')
WITH CHECK (auth.uid() = user_id AND status = 'cancelled');

DROP POLICY IF EXISTS "Staff update order status" ON orders;
CREATE POLICY "Staff update order status"
ON orders FOR UPDATE
TO authenticated
USING (is_staff())
WITH CHECK (is_staff());

-- grants
GRANT SELECT ON products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON products TO authenticated;
GRANT SELECT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON orders TO authenticated;
