# Environment Variables Reference

Template file: [env-example.txt](file:///Users/emon/Desktop/Emon%20Profile/emon-portfolio-source/env-example.txt) and [frontend/.env.example](file:///Users/emon/Desktop/Emon%20Profile/emon-portfolio-source/frontend/.env.example).

## Frontend (`frontend/.env` and Vercel)
| Variable | Required | Public? | Description |
|---|---|---|---|
| `REACT_APP_SUPABASE_URL` | Yes (cloud) | Yes | Supabase project URL (`https://<ref>.supabase.co`) |
| `REACT_APP_SUPABASE_ANON_KEY` | Yes (cloud) | Yes | Supabase anon public key (protected by RLS) |
| `REACT_APP_BACKEND_URL` | Local fallback | Yes | Local FastAPI URL (`http://localhost:8001`) when Supabase vars are unset |

> Never put `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, or `JWT_SECRET` in `REACT_APP_*` variables.

## Supabase Edge Function (`submit-contact`)
Set via `supabase secrets set`:
| Variable | Required | Description |
|---|---|---|
| `RESEND_API_KEY` | Yes (for email) | Resend API key (`re_...`) |
| `RESEND_FROM_EMAIL` | Yes | Verified sender, e.g. `Midnight Ember <noreply@yourdomain.com>` or `onboarding@resend.dev` |
| `ADMIN_NOTIFY_EMAIL` | Yes | Destination inbox for contact notifications |
| `SITE_URL` | Yes | Production URL (used in email link to `/admin`) |
| `ALLOWED_ORIGINS` | Yes | Comma-separated CORS origins (`https://your-site.vercel.app,http://localhost:3000`) |
| `SEND_VISITOR_ACK` | No | `'true'` to send visitor confirmation email (default `'false'`) |

## Migration Script & Optional Local FastAPI (`backend/.env`)
| Variable | Description |
|---|---|
| `MONGO_URL` / `DB_NAME` | Local MongoDB connection (`mongodb://localhost:27017` / `test_database`) |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | Used only by `scripts/migrate_mongo_to_supabase.py` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Admin account credentials for seeding/migration |
| `JWT_SECRET` | 64-char hex secret for local FastAPI JWT auth |
| `CORS_ORIGINS` | Allowed origins for local FastAPI (`http://localhost:3000,http://127.0.0.1:3000`) |
| `COOKIE_SECURE` | `'false'` on local HTTP, `'true'` on HTTPS |
