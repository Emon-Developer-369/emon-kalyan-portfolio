# ANTIGRAVITY HANDOFF — Emon Kalyan Portfolio ("Midnight Ember")

Concise technical instructions for Google Antigravity. Read this fully before touching code.
Source archive: `emon-portfolio-complete-backup.zip` (structure preserved).

## 0. GOLDEN RULES
1. **Do NOT rebuild from scratch.** The app is complete and working. Inspect, then extend.
2. **Never remove or replace the Midnight Ember theme or the anime artwork.** The two AI-generated
   illustrations (hero developer scene, moonlit torii) are original, licensed-safe assets — keep them.
3. **Never fabricate content**: no invented jobs, skill percentages, certificates, project links or
   fake success messages. Projects section uses honest "Coming Soon" placeholders until the owner
   supplies real repos.
4. Ask before destructive changes (deleting routes, changing auth, replacing images).
5. Secrets live only in `.env` files (excluded from the backup). Use `.env.example` for names.

## 1. STACK
- **Frontend**: React 19 (Create React App + craco), Tailwind CSS 3, framer-motion 11, lenis
  (smooth scroll), sonner (toasts), lucide-react (icons), axios. Port 3000 (`yarn start`).
- **Backend**: FastAPI + Motor (async MongoDB) + bcrypt + PyJWT + httpx. Port 8001,
  all routes prefixed `/api` (`uvicorn server:app --port 8001`).
- **Database**: MongoDB (`MONGO_URL`, `DB_NAME` from backend/.env). Collections:
  `contact_messages`, `users`, `login_attempts`.
- **Email**: Emergent-managed Resend proxy (`https://integrations.emergentagent.com/api/v1/email/send`,
  header `X-Email-Key`). If `EMERGENT_EMAIL_KEY` is empty, email notifications are skipped and the
  contact form still works. On Antigravity machines without this key, wire any SMTP/Resend account
  in `notify_new_message()` in `backend/server.py`.

## 2. STRUCTURE
```
backend/server.py          # entire API: contact, auth, messages, email notify, admin seed
backend/requirements.txt   # pinned Python deps
frontend/src/App.js        # routes: "/" portfolio, "/admin" inbox; Toaster + ErrorBoundary
frontend/src/data/config.js# CENTRAL CONTENT CONFIG (identity, socials, skills, timeline, projects)
frontend/src/components/   # Navbar, Hero, EmberCanvas, Marquee, About, Skills, Projects,
                           # Contact, Footer (+BackToTop), Reveal(+SectionHeading), icons, ErrorBoundary
frontend/src/pages/AdminInbox.jsx  # admin login + message list (reply/delete)
frontend/src/lib/scroll.js # lenis init + scrollToId/scrollToTop helpers
frontend/public/           # favicon.svg (EK monogram), index.html (fonts, meta)
```

## 3. API ENDPOINTS
| Method | Path | Auth | Purpose |
|---|---|---|---|
| GET | /api/ | – | health message |
| GET | /api/health | – | `{status:"ok"}` |
| POST | /api/contact | – | save message (validation; 90s duplicate block; fires email notify async) |
| POST | /api/auth/login | – | admin login → httpOnly cookie + access_token body; 5 fails = 15 min lockout |
| GET | /api/auth/me | cookie/Bearer | current admin |
| POST | /api/auth/logout | – | clears cookie |
| GET | /api/messages | admin | list messages (last 30 days, non-deleted), newest first |
| DELETE | /api/messages/{id} | admin | SOFT delete (sets `deleted: true`; nothing hard-deleted) |

Admin is seeded on startup ONLY if missing (from `ADMIN_EMAIL`/`ADMIN_PASSWORD`). The seed never
overwrites an existing admin — if the password changes in .env, update the stored bcrypt hash too.

## 4. FRONTEND BEHAVIOUR
- Single-page portfolio + one protected route `/admin` (React Router `BrowserRouter`).
- `frontend/src/data/config.js` is the single place to edit: name, emails (3), WhatsApp, LinkedIn,
  GitHub, skills, learning timeline, PROJECTS array, PROJECT_SLOTS.
- Real project card renders Source/Live buttons ONLY when URLs exist in config.
- Lenis smooth scroll; anchor scroll via `scrollToId()` (offset -72). `prefers-reduced-motion`
  disables lenis + animations (EmberCanvas, parallax, marquee via CSS media query).
- Contact form: client validation + server validation; sonner toasts; duplicate-submit guarded.
- Reply buttons in inbox: "Reply by Email" opens Gmail compose in a NEW tab
  (`https://mail.google.com/mail/?view=cm&to=...&su=...`); "Mail app" is the mailto fallback.
- testids: all interactive elements carry `data-testid` (e.g. `contact-input-name`,
  `admin-login-submit`, `nav-admin-login`) — keep them when editing.

## 5. LOCAL SETUP (macOS)
See `EMON_KALYAN_PORTFOLIO_COMPLETE_HANDOFF.pdf` § Setup for the full walkthrough. Short version:
`brew install node python mongodb-community` → `python3 -m venv venv && pip install -r backend/requirements.txt`
→ copy `.env.example` → `backend/.env` (fill MONGO_URL, JWT_SECRET, ADMIN_*) and `frontend/.env`
(`REACT_APP_BACKEND_URL=http://localhost:8001`) → run `uvicorn server:app --port 8001` in backend/
and `yarn install && yarn start` in frontend/ → open http://localhost:3000.

## 6. WHAT TO DO NEXT (suggested order)
1. Inspect source + run locally per §5; verify contact form saves to MongoDB.
2. Verify /admin login, message list, delete, reply buttons.
3. Email notifications: either supply `EMERGENT_EMAIL_KEY` (Emergent) or swap in the owner's own
   Resend/SMTP credentials inside `notify_new_message()`.
4. Replace the Projects "Coming Soon" placeholders with the owner's real repos
   (`frontend/src/data/config.js` → PROJECTS; GitHub: https://github.com/Emon-Developer-369).
5. Add CV download button when the owner supplies a CV file (PDF master brief says: never fake it).
6. Optional polish: unread badges, admin message search, OG image.

## 7. OWNER CONTACT POINTS (public, already on the site)
Emails: pokemonultra262@gmail.com, emonkalyan369@gmail.com, ninetaile262@gmail.com ·
LinkedIn: /in/emon-kalyan-5a702b436 · WhatsApp: +91 8509260736 · GitHub: Emon-Developer-369