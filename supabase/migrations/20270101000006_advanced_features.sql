/*
# Advanced Marketplace Features Schema
Adds wholesale/bulk pricing, loyalty points, referrals, product Q&A, and fraud alerts.
*/

ALTER TABLE products ADD COLUMN IF NOT EXISTS wholesale_price bigint;
ALTER TABLE products ADD COLUMN IF NOT EXISTS min_order_qty integer NOT NULL DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS bulk_discount_percent numeric(5,2) NOT NULL DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS spec_pdf_url text;

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS loyalty_points integer NOT NULL DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS referral_code text UNIQUE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS referred_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS product_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  question text NOT NULL,
  answer text,
  answered_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fraud_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  severity text NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  reason text NOT NULL,
  resolved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE product_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE fraud_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public reads questions" ON product_questions;
CREATE POLICY "Public reads questions" ON product_questions FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Users ask questions" ON product_questions;
CREATE POLICY "Users ask questions" ON product_questions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Staff manages fraud alerts" ON fraud_alerts;
CREATE POLICY "Staff manages fraud alerts" ON fraud_alerts FOR ALL TO authenticated USING (is_staff()) WITH CHECK (is_staff());

GRANT SELECT ON product_questions TO anon, authenticated;
GRANT INSERT ON product_questions TO authenticated;
GRANT ALL ON fraud_alerts TO authenticated;
