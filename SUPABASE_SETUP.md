# Supabase Setup Guide — Midnight Ember Portfolio

This guide walks through connecting your Supabase project for PostgreSQL, Auth, Realtime, Storage, and the `submit-contact` Edge Function.

## 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Note your **Project URL** (`REACT_APP_SUPABASE_URL`), **anon public key** (`REACT_APP_SUPABASE_ANON_KEY`), and **service_role key** (server/migration only — **never** expose in frontend).

## 2. Apply Database & Storage Migrations
Run both SQL files in the Supabase SQL Editor (or via `supabase db push` after `supabase link`):
1. `supabase/migrations/001_initial_schema.sql` — creates `profiles`, `contact_messages`, `notification_logs`, `site_settings`, RLS policies, and enables Realtime on `contact_messages`.
2. `supabase/migrations/002_storage_buckets.sql` — creates `portfolio-assets` (public read, admin write) and `admin-documents` (admin-only) storage buckets.

## 3. Configure Resend & Deploy Edge Function
1. Create an API key at [resend.com](https://resend.com) and verify your sending domain (or use `onboarding@resend.dev` for initial testing).
2. Link and set secrets with the Supabase CLI:
   ```bash
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase secrets set \
     RESEND_API_KEY="re_..." \
     RESEND_FROM_EMAIL="Midnight Ember <onboarding@resend.dev>" \
     ADMIN_NOTIFY_EMAIL="emonkalyan369@gmail.com" \
     SITE_URL="https://your-portfolio.vercel.app" \
     ALLOWED_ORIGINS="https://your-portfolio.vercel.app,http://localhost:3000" \
     SEND_VISITOR_ACK="false"
   supabase functions deploy submit-contact --no-verify-jwt
   ```
   > `--no-verify-jwt` allows public portfolio visitors to submit the contact form; the function itself validates input, rate-limits, and writes using `SUPABASE_SERVICE_ROLE_KEY`.

## 4. Create Your Admin Account & Migrate MongoDB Data
Run the migration script locally (it exports a backup first, creates/links your admin user in Supabase Auth + `profiles`, and migrates existing messages):
```bash
SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co" \
SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY" \
ADMIN_EMAIL="emonkalyan369@gmail.com" \
ADMIN_PASSWORD="YOUR_STRONG_PASSWORD" \
./backend/venv/bin/python scripts/migrate_mongo_to_supabase.py
```

## 5. Enable Password Reset Redirects
In Supabase Dashboard → **Authentication → URL Configuration**:
- Set **Site URL** to `https://your-portfolio.vercel.app`
- Add `https://your-portfolio.vercel.app/admin` and `http://localhost:3000/admin` to **Redirect URLs**.
