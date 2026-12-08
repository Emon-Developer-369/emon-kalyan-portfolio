# Midnight Ember — Emon Kalyan Portfolio

[![Live on Vercel](https://img.shields.io/badge/Live-Vercel-000000?style=flat&logo=vercel)](https://emon-kalyan-portfolio.vercel.app)

Full-stack developer portfolio for **Emon Kalyan** (Polaris School of Technology, Batch 2026–2030), built with **React 19**, **Tailwind CSS**, **Framer Motion**, **Lenis**, and **Supabase** (PostgreSQL, Auth, Realtime, Storage, Edge Functions) with **Resend** email notifications.

**Live Website:** https://emon-kalyan-portfolio.vercel.app

---

## Features
- **Midnight Ember UI:** Dark luxury theme (`#070707` canvas, `#FF7417` ember accents), custom particle canvas, smooth Lenis scrolling, and anime-inspired artwork.
- **Contact Form (`submit-contact` Edge Function):** Client & server validation, 90-second duplicate submission blocking, rate limiting, PostgreSQL persistence, and Resend email notifications with retry handling and delivery logging (`notification_logs`).
- **Real-Time Admin Inbox (`/admin`):**
  - Protected by **Supabase Auth** (`profiles.role === 'admin'` + Row Level Security).
  - Cross-browser **Supabase Realtime** synchronization (`INSERT`, `UPDATE`, `DELETE`) for new messages, read/unread status, and soft deletes.
  - Unread notification badge, dashboard counts, search, status filters, and Gmail reply integration.

---

## Architecture
```text
frontend/                  # React 19 + CRACO + Tailwind CSS + @supabase/supabase-js
  vercel.json              # Vercel SPA rewrites + security headers
supabase/
  migrations/              # PostgreSQL schema, RLS policies, Storage buckets, role grants
  functions/submit-contact # Deno Edge Function for contact validation & Resend email
scripts/
  migrate_mongo_to_supabase.py  # Idempotent MongoDB -> Supabase migration utility
backend/                   # Optional local FastAPI + MongoDB fallback server
tests/                     # Automated pytest suite
```

---

## Local Setup

### 1. Prerequisites
- Node.js 20+ & Yarn (`corepack yarn`)
- Supabase CLI (`brew install supabase/tap/supabase`)
- Python 3.9+ (optional, for migration script / local FastAPI fallback)

### 2. Environment Variables
Copy the templates and fill in your own project values (never commit `.env` files):
```bash
cp frontend/.env.example frontend/.env
```
Set `REACT_APP_SUPABASE_URL` and `REACT_APP_SUPABASE_ANON_KEY` in `frontend/.env`.
See [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) and [SUPABASE_SETUP.md](SUPABASE_SETUP.md) for Edge Function secrets (`RESEND_API_KEY`, `ADMIN_NOTIFY_EMAIL`, etc.).

### 3. Run Locally
```bash
cd frontend
corepack yarn install
corepack yarn start
```
Open `http://localhost:3000` (and `/admin` for the inbox).

---

## Documentation
- [SUPABASE_SETUP.md](SUPABASE_SETUP.md) — Supabase project, migrations, Resend Edge Function, and Auth setup
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) — PostgreSQL tables, indexes, and RLS policies
- [ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) — Frontend, Edge Function, and migration env vars
- [DEPLOYMENT.md](DEPLOYMENT.md) — GitHub + Vercel production deployment steps
- [MIGRATION_REPORT.md](MIGRATION_REPORT.md) — MongoDB backup and migration report
- [TEST_REPORT.md](TEST_REPORT.md) — Automated and live production test results
- [FINAL_HANDOFF.md](FINAL_HANDOFF.md) — Production URLs and handoff summary
