/*
# Couriers, Live Delivery Tracking, Email Notifications & Test/Live Payment Configs
Safe to re-run (idempotent).
*/

-- 1. Couriers
CREATE TABLE IF NOT EXISTS couriers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  vehicle_type text NOT NULL DEFAULT 'flatbed' CHECK (vehicle_type IN ('van', 'flatbed', 'crane', 'dump_truck')),
  vehicle_plate text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  current_lat numeric(9,6),
  current_lon numeric(9,6),
  last_gps_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Deliveries (links orders -> couriers + live GPS tracking)
CREATE TABLE IF NOT EXISTS deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  courier_id uuid REFERENCES couriers(id) ON DELETE SET NULL,
  zone_id uuid REFERENCES delivery_zones(id) ON DELETE SET NULL,
  pickup_lat numeric(9,6),
  pickup_lon numeric(9,6),
  pickup_address text NOT NULL DEFAULT '',
  dropoff_lat numeric(9,6),
  dropoff_lon numeric(9,6),
  dropoff_address text NOT NULL DEFAULT '',
  distance_km numeric(8,2),
  estimated_minutes integer,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('pending', 'assigned', 'picked_up', 'in_transit', 'delivered', 'failed')),
  courier_lat numeric(9,6),
  courier_lon numeric(9,6),
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Email & Security Notification Logs
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  channel text NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
  event_type text NOT NULL, -- registration, order_confirmed, payment_confirmed, delivery_update, security_alert
  recipient text NOT NULL,
  subject text NOT NULL DEFAULT '',
  body_preview text NOT NULL DEFAULT '',
  status text NOT NULL CHECK (status IN ('queued', 'sent', 'failed', 'sandbox')),
  provider text NOT NULL DEFAULT 'system',
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Separate TEST and LIVE payment provider configs (PUBLIC metadata only; secrets stay in Edge Function env)
CREATE TABLE IF NOT EXISTS payment_provider_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('payme', 'payme_subscribe', 'click', 'uzum', 'bank_acquiring')),
  environment text NOT NULL CHECK (environment IN ('test', 'live')),
  enabled boolean NOT NULL DEFAULT false,
  merchant_id text NOT NULL DEFAULT '',
  service_id text NOT NULL DEFAULT '',
  supported_cards text[] NOT NULL DEFAULT ARRAY['uzcard', 'humo'],
  endpoint_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, environment)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_deliveries_order ON deliveries(order_id);
CREATE INDEX IF NOT EXISTS idx_deliveries_courier ON deliveries(courier_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id, created_at DESC);

-- RLS
ALTER TABLE couriers ENABLE ROW LEVEL SECURITY;
ALTER TABLE deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_provider_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Staff manages couriers" ON couriers;
CREATE POLICY "Staff manages couriers"
ON couriers FOR ALL TO authenticated USING (is_staff()) WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Order owner reads delivery" ON deliveries;
CREATE POLICY "Order owner reads delivery"
ON deliveries FOR SELECT TO authenticated
USING (
  is_staff() OR EXISTS (
    SELECT 1 FROM orders o WHERE o.id = deliveries.order_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Staff manages deliveries" ON deliveries;
CREATE POLICY "Staff manages deliveries"
ON deliveries FOR ALL TO authenticated USING (is_staff()) WITH CHECK (is_staff());

DROP POLICY IF EXISTS "Owner reads own notifications" ON notifications;
CREATE POLICY "Owner reads own notifications"
ON notifications FOR SELECT TO authenticated USING (auth.uid() = user_id OR is_staff());

DROP POLICY IF EXISTS "Public reads enabled payment configs" ON payment_provider_configs;
CREATE POLICY "Public reads enabled payment configs"
ON payment_provider_configs FOR SELECT TO anon, authenticated USING (enabled = true OR is_staff());

DROP POLICY IF EXISTS "Staff manages payment configs" ON payment_provider_configs;
CREATE POLICY "Staff manages payment configs"
ON payment_provider_configs FOR ALL TO authenticated USING (is_staff()) WITH CHECK (is_staff());

GRANT SELECT ON payment_provider_configs TO anon, authenticated;
GRANT ALL ON couriers, deliveries, payment_provider_configs TO authenticated;
GRANT SELECT ON notifications TO authenticated;

-- Seed TEST and LIVE rows (disabled until merchant agreements & secrets are configured)
INSERT INTO payment_provider_configs (provider, environment, enabled, supported_cards) VALUES
  ('payme', 'test', true, ARRAY['uzcard', 'humo']),
  ('payme', 'live', false, ARRAY['uzcard', 'humo']),
  ('payme_subscribe', 'test', false, ARRAY['uzcard', 'humo']),
  ('payme_subscribe', 'live', false, ARRAY['uzcard', 'humo']),
  ('click', 'test', true, ARRAY['uzcard', 'humo']),
  ('click', 'live', false, ARRAY['uzcard', 'humo']),
  ('uzum', 'test', false, ARRAY['uzcard', 'humo', 'visa', 'mastercard']),
  ('uzum', 'live', false, ARRAY['uzcard', 'humo', 'visa', 'mastercard']),
  ('bank_acquiring', 'test', false, ARRAY['uzcard', 'humo', 'visa', 'mastercard']),
  ('bank_acquiring', 'live', false, ARRAY['uzcard', 'humo', 'visa', 'mastercard'])
ON CONFLICT (provider, environment) DO NOTHING;
