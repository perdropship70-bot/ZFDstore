# QurilishBozor — Production Backend Setup Guide

This document lists **every external service, database migration, and Edge Function** required to take **QurilishBozor** from sandbox/test mode to live production. **No secret keys are stored in frontend code.**

---

## 1. Database Migrations (Supabase PostgreSQL)
Run the SQL files in `supabase/migrations/` in chronological order in the **Supabase SQL Editor** (or via `supabase db push`):
1. `20261230082141_create_construction_store_schema.sql`
2. `20261230082810_seed_construction_catalog.sql`
3. `20270101000000_marketplace_full_schema.sql`
4. `20270101000001_seed_marketplace_data.sql`
5. `20270101000002_add_manager_role_and_gmails.sql`
6. `20270101000003_add_merchant_bank_account.sql`
7. `20270101000004_production_backend_system.sql` — adds `seller` role, `delivery_zones`, `login_history`, `otp_codes` (hashed), `sms_logs`, `saved_payment_methods` (tokens only), `payment_transactions`, `refunds`, `seller_payouts`, `product_reviews`, `support_tickets`, `audit_logs`, and strict RLS policies.

---

## 2. Environment Variables
### Frontend (`.env` / Netlify env vars — public only)
```env
VITE_SUPABASE_URL=https://<PROJECT-REF>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
VITE_GOOGLE_MAPS_API_KEY=<referrer-restricted-maps-key> # optional; falls back to OpenStreetMap
```

### Backend (Supabase Edge Function Secrets — NEVER commit or prefix with `VITE_`)
```bash
supabase secrets set OTP_PEPPER=<strong-random-string>
supabase secrets set ESKIZ_EMAIL=<your-eskiz-email>
supabase secrets set ESKIZ_PASSWORD=<your-eskiz-password>
supabase secrets set ESKIZ_FROM=4546
supabase secrets set PAYME_SECRET_KEY=<payme-business-secret>
supabase secrets set CLICK_SECRET_KEY=<click-merchant-secret>
supabase secrets set UZUM_SECRET_KEY=<uzum-business-secret>
```

---

## 3. Deploy Edge Functions (Server-Side APIs)
```bash
supabase functions deploy send-payment-sms
supabase functions deploy verify-otp
supabase functions deploy create-payment
supabase functions deploy payme-webhook
supabase functions deploy click-webhook
supabase functions deploy uzum-webhook
```

Configure these webhook URLs inside each provider's merchant dashboard:
- **Payme Business:** `https://<PROJECT-REF>.supabase.co/functions/v1/payme-webhook`
- **Click Business:** `https://<PROJECT-REF>.supabase.co/functions/v1/click-webhook`
- **Uzum Business:** `https://<PROJECT-REF>.supabase.co/functions/v1/uzum-webhook`

---

## 4. Roles & Configured Gmail Accounts
Roles supported by DB & RBAC: `client`, `seller`, `admin`, `manager`, `boss`.
Configured Gmail staff accounts (auto-assigned on Google OAuth sign-in by `handle_new_user()` trigger):
- **Boss (`#/boss`):** `perdropship70@gmail.com`
- **Manager (`#/manager`):** `yt_mrx350@gmail.com`
- **Admin (`#/admin`):** `abduxalilovabduraxmon2@gmail.com`
- **Seller (`#/seller`):** store profile, warehouse location, products/stock, incoming orders, earnings/payouts.
- **Client (`#/client`):** profile, orders, tracking, favorites, addresses, saved payment tokens.

---

## 5. Honest Status: Sandbox vs. Live Integrations
- **Database & Auth:** Live immediately once `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` are configured; otherwise uses local persistent storage for testing.
- **SMS OTP:** Uses `send-payment-sms` + `verify-otp` Edge Functions (Eskiz.uz) when deployed with server secrets. Currently in sandbox/test mode in browser preview.
- **Payments (Payme / Click / Uzum):** Single settlement bank account (`H/r`, MFO, STIR, OKED) is configurable in **Admin → Settings**. Real money processing requires merchant contracts + server secrets + webhook deployment. Raw card numbers and CVVs are **never stored**.
- **Maps:** OpenStreetMap works out-of-the-box with GPS & district selection. Add `VITE_GOOGLE_MAPS_API_KEY` if you want Google Places autocomplete & Google Maps tiles.
