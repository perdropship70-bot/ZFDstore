# Supabase & Google OAuth Setup Guide — QurilishBozor

QurilishBozor runs in **two seamless modes**:
1. **Production mode (Supabase PostgreSQL + Supabase Auth + Google OAuth):** Active automatically when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set in `.env`.
2. **Local persistent mode (Browser `localStorage` DB):** Active automatically when `.env` is not configured, allowing full testing of storefront, cart, checkout, Client/Admin/Boss panels, and RBAC right away.

## 1. Create a Supabase Project
1. Go to https://supabase.com and create a free project.
2. Open **SQL Editor** and run the migrations in `supabase/migrations/` in chronological order:
   - `20261230082141_create_construction_store_schema.sql`
   - `20261230082810_seed_construction_catalog.sql`
   - `20270101000000_marketplace_full_schema.sql`
   - `20270101000001_seed_marketplace_data.sql`

## 2. Configure Environment Variables
1. Copy `.env.example` to `.env`.
2. From Supabase **Project Settings → API**, copy:
   - `Project URL` → `VITE_SUPABASE_URL`
   - `anon public` key → `VITE_SUPABASE_ANON_KEY`
3. **SECURITY:** Never place `service_role` keys or Google Client Secrets in `.env` or frontend code.

## 3. Enable Email Confirmation
1. In Supabase **Authentication → Providers → Email**, enable email confirmations.
2. Under **Authentication → URL Configuration**, set the site URL and add every allowed return URL, including `http://localhost:5173` and your production site URL.
3. Email/password registration sends a confirmation link to the address entered by the user. The app keeps the user on the registration page until they confirm it.
4. For reliable production delivery, configure a custom SMTP provider in the Supabase Auth SMTP settings. The built-in mailer is intended for testing and has strict sending limits.

## 4. Enable Google OAuth
1. In Google Cloud Console (https://console.cloud.google.com):
   - Create/select a project.
   - Configure **OAuth consent screen** (External).
   - Go to **Credentials → Create Credentials → OAuth client ID → Web application**.
   - Add Authorized redirect URI: `https://<YOUR-PROJECT-REF>.supabase.co/auth/v1/callback`
   - Copy the **Client ID** and **Client Secret**.
2. In Supabase Dashboard:
   - Go to **Authentication → Providers → Google**.
   - Toggle **Enabled**, paste the **Client ID** and **Client Secret**, and save.
   - Under **Authentication → URL Configuration**, add your site URL (e.g., `http://localhost:5173` and your Netlify production URL) to **Redirect URLs**.

## 5. Roles & First Boss User
- The **very first user** to sign up is automatically assigned the `boss` role by the `trg_first_user_boss` database trigger.
- Subsequent users default to `client`.
- Only a `boss` can promote/demote users between `client`, `admin`, and `boss`.

## 6. Deploy to Netlify
- Build command: `npm run build`
- Publish directory: `dist`
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Netlify **Site settings → Environment variables**.
