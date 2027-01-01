/*
# QurilishBozor — Complete Production Backend Relational Schema

Extends existing tables safely (idempotent) with:
- 'seller' role in profiles + phone verification metadata
- login_history (security & session log)
- otp_codes (SHA-256 hashed SMS OTPs with expiry & rate limit tracking)
- sms_logs (SMS provider audit trail)
- saved_payment_methods (tokenized ONLY — zero raw PAN/CVV!)
- payment_transactions (immutable gateway ledger)
- refunds (refund/cancellation workflow)
- delivery_zones (configurable fee & distance rules)
- seller_payouts (single-settlement payout history to sellers)
- product_reviews (customer ratings & reviews)
- support_tickets (customer support messages)
- audit_logs (admin/manager/boss action trail)
*/

-- 1. Upgrade profiles role & verification columns
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('client', 'seller', 'admin', 'manager', 'boss'));

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone_verified_at timestamptz;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

-- 2. Upgrade sellers with owner & warehouse coordinates
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS owner_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS inn text NOT NULL DEFAULT '';
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS warehouse_address text NOT NULL DEFAULT '';
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS warehouse_lat numeric(9,6);
ALTER TABLE sellers ADD COLUMN IF NOT EXISTS warehouse_lon numeric(9,6);

-- 3. Upgrade addresses with coordinates & district
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS district text NOT NULL DEFAULT '';
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS lat numeric(9,6);
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS lon numeric(9,6);

-- 4. Delivery zones (configurable by Admin)
CREATE TABLE IF NOT EXISTS delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_uz text NOT NULL,
  name_ru text NOT NULL,
  name_en text NOT NULL,
  region text NOT NULL,
  center_lat numeric(9,6) NOT NULL,
  center_lon numeric(9,6) NOT NULL,
  radius_km numeric(6,2) NOT NULL DEFAULT 25,
  base_fee bigint NOT NULL DEFAULT 45000 CHECK (base_fee >= 0),
  per_km_fee bigint NOT NULL DEFAULT 3000 CHECK (per_km_fee >= 0),
  free_threshold bigint NOT NULL DEFAULT 1500000 CHECK (free_threshold >= 0),
  estimated_hours integer NOT NULL DEFAULT 24,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Upgrade orders with delivery coordinates & distance
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_zone_id uuid REFERENCES delivery_zones(id) ON DELETE SET NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_lat numeric(9,6);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_lon numeric(9,6);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_distance_km numeric(8,2);

-- 6. Login history (account security)
CREATE TABLE IF NOT EXISTS login_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('google', 'email', 'phone_otp')),
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 7. OTP codes (SERVER-SIDE ONLY — hashed, never readable by anon/clients)
CREATE TABLE IF NOT EXISTS otp_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('register', 'login', 'phone_verify', 'password_reset', 'payment')),
  code_hash text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  max_attempts integer NOT NULL DEFAULT 5,
  used_at timestamptz,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 8. SMS logs
CREATE TABLE IF NOT EXISTS sms_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  phone text NOT NULL,
  provider text NOT NULL DEFAULT 'eskiz',
  event_type text NOT NULL,
  message_preview text NOT NULL DEFAULT '',
  status text NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'sandbox')),
  provider_ref text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Saved payment methods (TOKENS ONLY — NEVER raw card numbers or CVV)
CREATE TABLE IF NOT EXISTS saved_payment_methods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('payme', 'click', 'uzum')),
  token text NOT NULL,
  brand text NOT NULL CHECK (brand IN ('uzcard', 'humo', 'visa', 'mastercard')),
  masked_pan text NOT NULL, -- e.g. "8600 **** **** 1234"
  exp_month char(2) NOT NULL,
  exp_year char(2) NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. Payment transactions (immutable gateway audit ledger)
CREATE TABLE IF NOT EXISTS payment_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider text NOT NULL CHECK (provider IN ('payme', 'click', 'uzum', 'cash', 'transfer')),
  external_tx_id text,
  state text NOT NULL CHECK (state IN ('pending', 'authorized', 'paid', 'failed', 'cancelled', 'refunded')),
  amount_uzs bigint NOT NULL CHECK (amount_uzs >= 0),
  error_code text,
  error_note text,
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. Refunds workflow
CREATE TABLE IF NOT EXISTS refunds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  requested_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  amount_uzs bigint NOT NULL CHECK (amount_uzs >= 0),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'approved', 'processing', 'completed', 'rejected')),
  resolution_note text,
  processed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 12. Seller payouts
CREATE TABLE IF NOT EXISTS seller_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
  gross_amount bigint NOT NULL CHECK (gross_amount >= 0),
  commission_deducted bigint NOT NULL DEFAULT 0 CHECK (commission_deducted >= 0),
  net_payout bigint NOT NULL CHECK (net_payout >= 0),
  reference text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 13. Product reviews
CREATE TABLE IF NOT EXISTS product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 14. Support tickets
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  staff_reply text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 15. Audit logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role text NOT NULL DEFAULT 'system',
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_otp_phone_purpose ON otp_codes(phone, purpose, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sms_logs_created ON sms_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_login_history_user ON login_history(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_pm_user ON saved_payment_methods(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_order ON payment_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_refunds_order ON refunds(order_id);
CREATE INDEX IF NOT EXISTS idx_payouts_seller ON seller_payouts(seller_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at DESC);

-- Helper function: is_seller()
CREATE OR REPLACE FUNCTION is_seller()
RETURNS boolean
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'seller' AND status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION is_seller() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_seller() TO authenticated;

-- Enable RLS on all new tables
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE otp_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE refunds ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- Policies
DROP POLICY IF EXISTS "Public reads active delivery zones" ON delivery_zones;
CREATE POLICY "Public reads active delivery zones"
ON delivery_zones FOR SELECT TO anon, authenticated USING (is_active = true OR is_staff());

DROP POLICY IF EXISTS "Staff manages delivery zones" ON delivery_zones;
CREATE POLICY "Staff manages delivery zones"
ON delivery_zones FOR ALL TO authenticated USING (is_staff()) WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Owner reads login history" ON login_history;
CREATE POLICY "Owner reads login history"
ON login_history FOR SELECT TO authenticated USING (auth.uid() = user_id OR is_staff());

-- otp_codes has NO client policies (only service_role inside Edge Functions can touch it)

DROP POLICY IF EXISTS "Staff reads sms logs" ON sms_logs;
CREATE POLICY "Staff reads sms logs"
ON sms_logs FOR SELECT TO authenticated USING (is_staff());

DROP POLICY IF EXISTS "Owner manages saved payment tokens" ON saved_payment_methods;
CREATE POLICY "Owner manages saved payment tokens"
ON saved_payment_methods FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Staff reads payment transactions" ON payment_transactions;
CREATE POLICY "Staff reads payment transactions"
ON payment_transactions FOR SELECT TO authenticated USING (is_staff());

DROP POLICY IF EXISTS "Users read own refunds" ON refunds;
CREATE POLICY "Users read own refunds"
ON refunds FOR SELECT TO authenticated USING (auth.uid() = requested_by OR is_staff());

DROP POLICY IF EXISTS "Users request own refunds" ON refunds;
CREATE POLICY "Users request own refunds"
ON refunds FOR INSERT TO authenticated WITH CHECK (auth.uid() = requested_by);

DROP POLICY IF EXISTS "Staff manages refunds" ON refunds;
CREATE POLICY "Staff manages refunds"
ON refunds FOR UPDATE TO authenticated USING (is_staff()) WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Seller reads own payouts" ON seller_payouts;
CREATE POLICY "Seller reads own payouts"
ON seller_payouts FOR SELECT TO authenticated
USING (
  is_staff() OR EXISTS (
    SELECT 1 FROM sellers s WHERE s.id = seller_payouts.seller_id AND s.owner_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Public reads reviews" ON product_reviews;
CREATE POLICY "Public reads reviews"
ON product_reviews FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Authenticated users write reviews" ON product_reviews;
CREATE POLICY "Authenticated users write reviews"
ON product_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Owner manages support tickets" ON support_tickets;
CREATE POLICY "Owner manages support tickets"
ON support_tickets FOR ALL TO authenticated
USING (auth.uid() = user_id OR is_staff())
WITH CHECK (auth.uid() = user_id OR is_staff());

DROP POLICY IF EXISTS "Staff reads audit logs" ON audit_logs;
CREATE POLICY "Staff reads audit logs"
ON audit_logs FOR SELECT TO authenticated USING (is_boss() OR is_manager() OR is_admin());

-- Grants
GRANT SELECT ON delivery_zones, product_reviews TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON delivery_zones, saved_payment_methods, support_tickets TO authenticated;
GRANT SELECT, INSERT, UPDATE ON refunds TO authenticated;
GRANT SELECT ON login_history, sms_logs, payment_transactions, seller_payouts, audit_logs TO authenticated;
GRANT INSERT ON product_reviews TO authenticated;

-- Seed default Uzbekistan delivery zones
INSERT INTO delivery_zones (name_uz, name_ru, name_en, region, center_lat, center_lon, radius_km, base_fee, per_km_fee, free_threshold, estimated_hours)
VALUES
  ('Toshkent shahri', 'Город Ташкент', 'Tashkent City', 'Toshkent shahri', 41.2995, 69.2401, 20, 45000, 3000, 1500000, 24),
  ('Toshkent viloyati', 'Ташкентская область', 'Tashkent Region', 'Toshkent viloyati', 41.2200, 69.3800, 80, 95000, 4500, 3500000, 48),
  ('Samarqand', 'Самарканд', 'Samarkand', 'Samarqand', 39.6542, 66.9597, 45, 140000, 5000, 5000000, 72),
  ('Farg‘ona vodiysi', 'Ферганская долина', 'Fergana Valley', 'Farg‘ona', 40.3842, 71.7843, 60, 160000, 5500, 5500000, 72)
ON CONFLICT DO NOTHING;
