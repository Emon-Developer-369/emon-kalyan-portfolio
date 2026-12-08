# Deployment Guide — Vercel + Supabase + GitHub

## Architecture in Production
- **Frontend (Vercel):** React 19 + CRACO static build (`frontend/build`) served via `vercel.json` with SPA fallback (`/(.*) -> /index.html`).
- **Database, Auth, Realtime, Storage (Supabase):** Managed cloud PostgreSQL, Auth, WebSocket Realtime, and Storage buckets.
- **Contact Form + Email Notifications (Supabase Edge Function `submit-contact` + Resend):** Serverless Deno endpoint on Supabase so `RESEND_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` never touch the browser or require a separate FastAPI server on Vercel.

> **Note on FastAPI (`backend/server.py`):** Vercel is configured for the React frontend + Supabase serverless backend. Keep `backend/` for local MongoDB fallback or if you later host FastAPI separately (e.g., Render/Railway/Fly.io).

## 1. GitHub Setup (Safe Push)
1. Verify `.env` files are ignored:
   ```bash
   git init
   git status
   ```
   Confirm `backend/.env`, `frontend/.env`, `backups/`, `backend/venv/`, and `node_modules/` do **not** appear in `git status`.
2. Commit and push to your private/public GitHub repo:
   ```bash
   git add .
   git commit -m "feat: Supabase cloud migration, realtime admin, Resend emails, Vercel config"
   git branch -M main
   git remote add origin https://github.com/Emon-Developer-369/YOUR_REPO.git
   git push -u origin main
   ```

## 2. Vercel Deployment
1. Import the GitHub repository in [vercel.com](https://vercel.com) (Vercel reads `vercel.json` at the repo root automatically).
2. Add these **Environment Variables** in Vercel Project Settings:
   - `REACT_APP_SUPABASE_URL` = `https://YOUR_PROJECT_REF.supabase.co`
   - `REACT_APP_SUPABASE_ANON_KEY` = `YOUR_SUPABASE_ANON_KEY`
3. Deploy. Verify:
   - `/` loads the Midnight Ember portfolio.
   - `/admin` loads cleanly on direct navigation / refresh (SPA rewrite).
   - Contact form submits to `submit-contact`, saves to Supabase, triggers Resend email, and updates `/admin` in real time.
