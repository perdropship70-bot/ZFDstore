# QurilishBozor — Master Production Architecture & Setup Guide

This guide documents **exactly what is implemented in code** and **which external accounts, merchant contracts, and credentials** are required to switch each module from **TEST / sandbox mode** to **LIVE production**.

---

## 1. Module Status Matrix (Honest Overview)

| Module | Code / Schema Status | Required to Go LIVE |
|---|---|---|
| Frontend UI (UZ/RU/EN, UZS) | Ready & built | Deploy `dist/` to Netlify |
| RBAC Panels (`Client`, `Seller`, `Admin`, `Manager`, `Boss`) | Ready & protected | Connect live Supabase project |
| Database Schema (PostgreSQL + RLS) | 8 SQL migrations ready | Run migrations in Supabase SQL Editor |
| Google OAuth Login | Adapter wired in `store.tsx` | Google Cloud OAuth Client ID + Supabase Provider |
| Firebase Phone Auth | Adapter in `src/lib/firebase.ts` | `npm i firebase` + Firebase Console Phone Auth |
| Uzbek SMS + Fallback (`Eskiz.uz → PlayMobile`) | `smsFallback.ts` + `send-payment-sms` | `ESKIZ_*` and/or `PLAYMOBILE_*` server secrets |
| Payments (`Payme`, `Payme Subscribe`, `Click`, `Uzum`, `Bank Acquiring`) | Adapters + webhook Edge Functions ready | Merchant agreements + public IDs + server secrets |
| Google Maps / Delivery Tracking | `maps.ts`, `delivery.ts`, `UzMapPicker`, `couriers` & `deliveries` tables | Optional `VITE_GOOGLE_MAPS_API_KEY` (OSM active by default) |

---

## 2. Database Migrations (Run in Order)
1. `20261230082141_create_construction_store_schema.sql`
2. `20261230082810_seed_construction_catalog.sql`
3. `20270101000000_marketplace_full_schema.sql`
4. `20270101000001_seed_marketplace_data.sql`
5. `20270101000002_add_manager_role_and_gmails.sql`
6. `20270101000003_add_merchant_bank_account.sql`
7. `20270101000004_production_backend_system.sql`
8. `20270101000005_couriers_notifications_and_env.sql`

---

## 3. Edge Functions & Webhooks
```bash
supabase functions deploy send-payment-sms
supabase functions deploy verify-otp
supabase functions deploy create-payment
supabase functions deploy payme-webhook
supabase functions deploy click-webhook
supabase functions deploy uzum-webhook
```

Set secrets strictly on the server:
```bash
supabase secrets set OTP_PEPPER=<random-secret>
supabase secrets set ESKIZ_EMAIL=... ESKIZ_PASSWORD=... ESKIZ_FROM=4546
supabase secrets set PLAYMOBILE_LOGIN=... PLAYMOBILE_PASSWORD=... PLAYMOBILE_ORIGINATOR=3700
supabase secrets set PAYME_SECRET_KEY=... PAYME_SUBSCRIBE_KEY=...
supabase secrets set CLICK_SECRET_KEY=... UZUM_SECRET_KEY=...
```

Register webhooks with providers:
- **Payme:** `https://<PROJECT-REF>.supabase.co/functions/v1/payme-webhook`
- **Click:** `https://<PROJECT-REF>.supabase.co/functions/v1/click-webhook`
- **Uzum:** `https://<PROJECT-REF>.supabase.co/functions/v1/uzum-webhook`

---

## 4. Configured Test Gmail Accounts
- **Boss (`#/boss`):** `perdropship70@gmail.com`
- **Manager (`#/manager`):** `yt_mrx350@gmail.com`
- **Admin (`#/admin`):** `abduxalilovabduraxmon2@gmail.com`

Raw card numbers, CVVs, and PIN codes are **never stored** in the database or frontend.
