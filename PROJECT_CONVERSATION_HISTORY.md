# PROJECT CONVERSATION HISTORY — Emon Kalyan Portfolio (Emergent build)

Honest, chronological record of the actual Emergent build conversation. No fabricated content;
separate conversations outside Emergent are NOT available and are not invented below.

## 1. Initial request
- Owner uploaded a PDF brief: "MIDNIGHT EMBER — Luxury Developer Edition" master prompt for a
  cinematic, anime-inspired, fully responsive developer portfolio for **Emon Kalyan**
  (Polaris School of Technology, Batch 2026–2030, first-year developer; web dev, Python, DSA).
- PDF rules: near-black canvas (#070707/#0A0A0A), electric ember orange (#FF7417), anime hero
  artwork (original only), honest content (no fake jobs, ratings, links), sections
  Home/About/Skills/Projects/Contact/Footer, premium motion, mobile-first, meta + favicon.

## 2. Owner's choice answers (asked once at kickoff)
- Show ALL three emails (pokemonultra262@gmail.com, emonkalyan369@gmail.com, ninetaile262@gmail.com)
  + WhatsApp number 8509260736 (explicit consent — overrides the PDF's privacy default).
- Do NOT use the PDF mockup projects (DevForge, Cyber Dashboard) — "go through my GitHub, use my projects".
- Skills: HTML, CSS, JavaScript, Python, DSA, Git **plus** React & Node.js (8 cards).
- Contact form must save to a real backend database. "First make, then I will inspect."

## 3. Build (same day, 2026-12-08)
- GitHub profile could not be found initially (web search + username guesses all failed; an
  unrelated 2017 "Emon-Kalyan" analytics account was rejected as not the owner). Decision: use the
  PDF master prompt's honest "Project coming soon" placeholders in a central config, swap later.
- Original artwork generated (Gemini image model): anime developer-at-midnight hero + moonlit torii
  for About. Design guidelines: dark canvas, ember accent, Clash Display / Satoshi / JetBrains Mono.
- Implemented: FastAPI POST /api/contact (field validation, 90-second duplicate suppression,
  MongoDB storage); React app with sticky scrollspy navbar (EK monogram), hero with masked
  line-by-line reveal ("Emon / Kalyan."), parallax artwork card with corner ticks, ember particle
  canvas, editorial marquee, About bento (Developer / Gamer "Always at it!" / Lifelong Learner),
  8 skill icon cards + honest 4-step learning timeline (no dates/percentages), projects placeholders,
  contact section (3 email cards with copy buttons, LinkedIn, WhatsApp), footer with
  Code • Create • Innovate + back-to-top, lenis smooth scrolling, framer-motion reveals,
  reduced-motion support, EK favicon + meta tags.
- Fixed during verification: missing `asyncio` import in server.py; horizontal overflow on mobile
  (root `overflow-x: clip`; verified `window.scrollX` stays 0); end-to-end form submit verified
  (toast + row in MongoDB via curl and mobile UI).

## 4. "E monogram doesn't look like E"
- Cause: the E glyph was drawn without its top arm. Added the top stroke in the navbar monogram
  (`components/icons.jsx`) and `public/favicon.svg`. Verified visually.

## 5. GitHub integration
- Owner supplied profile: **https://github.com/Emon-Developer-369**.
- Real repo **Medi-Vault** (role-based medical records portal, HTML/CSS/JS/Bootstrap 5, OJT
  learning project, synthetic data) became the first real project card with a "Source Code" button.
  Second repo "New-learner" excluded (not a showcase project). GitHub icon added to hero socials,
  contact section card and footer.

## 6. "Where do I see their messages?" → Admin Inbox
- Built private **/admin** page: login (email+password, bcrypt hash in MongoDB `users`, seeded on
  startup only if missing from env), httpOnly JWT cookie sessions (+ Bearer fallback),
  brute-force lockout (5 fails → 15 min), GET /api/messages (admin-only, newest first),
  message cards with "Reply by email", refresh, logout. Frontend switched to React Router
  ("/" portfolio, "/admin" inbox). Recorded in /app/memory/test_credentials.md.

## 7. Admin access + inbox upgrades
- "Admin" lock button added to navbar top-right (desktop) and mobile drawer → navigates to /admin.
- Per-message **Delete** (two-step "click again to confirm"; backend SOFT-deletes via
  `deleted: true` — no hard deletes) and **30-day auto-archive** (inbox lists only messages from
  the last 30 days).
- **Email notification** on every contact submission via Emergent's managed Resend proxy
  (verified HTTP 202 Accepted to the owner's Gmail; async, non-blocking; if the email key is
  absent/empty the message still saves and the send is skipped gracefully).

## 8. Reply + password changes
- Admin password updated in `backend/.env` and stored bcrypt hash (value redacted).
  old password verified rejected). Owner-chosen secret — not embedded in any source file.
- Notification email now contains an orange **"Reply to {name} by email"** button (mailto,
  visitor address pre-filled).
- Inbox **"Reply by Email"** opens Gmail compose in a NEW tab (to + "Re: subject" pre-filled),
  with a "Mail app" mailto fallback — verified target=_blank + correct href.

## 9. Backup request
- First backup delivered: `emon-portfolio-source.zip` (106 files, secrets excluded) via a
  public static link on the preview origin.

## 10. This handoff (final)
- Owner is migrating to Google Antigravity with limited credits. Deliverables produced in one
  consolidated operation: this archive + PDF + handoff docs + .env.example. No redesign, no app
  changes beyond a graceful no-op when the email key is missing.

## 11. Open items at handoff time
- Real CV file → add Download CV button (PDF brief forbids fake downloads).
- More real projects from GitHub as they ship; second repo "New-learner" pending owner decision.
- Email notification key on the new host (Antigravity) needs wiring for mail pings.
- Optional: unread badges, message search, OG image, project filters (only useful with >4 projects).