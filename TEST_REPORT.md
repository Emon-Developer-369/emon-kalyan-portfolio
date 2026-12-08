# Test Report — Midnight Ember Portfolio

## Executed Tests (Production, Cloud & Local)
| Test | Scope | Result | Notes |
|---|---|---|---|
| Live Vercel `/` & `/admin` | `https://emon-kalyan-portfolio.vercel.app` | **PASSED** | Both `/` and `/admin` SPA rewrite return `HTTP 200` with `X-Content-Type-Options: nosniff` and `X-Frame-Options: DENY`. |
| Production Bundle & Security | Live JS bundle on Vercel | **PASSED** | Contains `fsclaaqyrkvjkolfgtso.supabase.co` and zero server secrets (`RESEND_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`). |
| TEST 1 & 2: Production Contact + Resend Email | `POST /functions/v1/submit-contact` (`Origin: https://emon-kalyan-portfolio.vercel.app`) | **PASSED** | CORS allowed production origin, message `688e44dd-5d24-432b-860f-c23648dbced8` saved in Supabase, `email_notification_status: "sent"` to `ninetaile262@gmail.com`. |
| TEST 3 & 5 (API): Admin Auth, Read Sync & Soft Delete | Supabase Auth + PostgREST | **PASSED** | Logged in as `emonkalyan369@gmail.com`, verified `read_status` update and soft-delete cleanup. |
| TEST 7: Unauthorized Access / RLS | Anon `GET /rest/v1/contact_messages` & `notification_logs` | **PASSED** | Returned `0` rows for anonymous callers. |
| Supabase Migrations & MongoDB Migration | `001`, `002`, `003` + `migrate_mongo_to_supabase.py` | **PASSED** | 3/3 MongoDB messages + admin profile migrated; Storage buckets verified. |
| Local Pytest Suite & Production Build | `pytest -v tests/test_portfolio.py` & `corepack yarn build` | **PASSED** | `6/6` tests passed; React production build succeeded. |

## Manual Browser Checks (For Owner Verification)
- **Cross-Browser Realtime & Responsive UI:** Open `https://emon-kalyan-portfolio.vercel.app/admin` in two browsers (e.g., Chrome + Safari or mobile + desktop) and submit a message at `https://emon-kalyan-portfolio.vercel.app` to visually confirm live toast, unread badge, read/unread sync, and mobile/desktop responsiveness.
- **Supabase Auth Redirects (Dashboard Check):** Confirm `https://emon-kalyan-portfolio.vercel.app` and `https://emon-kalyan-portfolio.vercel.app/admin` are added under Supabase Dashboard → **Authentication → URL Configuration** for password reset emails.
