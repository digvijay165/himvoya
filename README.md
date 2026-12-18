<p align="center">
  <img src="docs/banner.svg" alt="Himvoya: India is waiting for you" width="100%">
</p>

<p align="center">
  <a href="https://himvoya.resumeiq.workers.dev/"><img alt="Live demo" src="https://img.shields.io/badge/live_demo-himvoya-133f37?style=for-the-badge&logo=cloudflare&logoColor=f2c230"></a>
  <img alt="React 19" src="https://img.shields.io/badge/react-19-14304a?style=for-the-badge&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/typescript-6-1a8e96?style=for-the-badge&logo=typescript&logoColor=white">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/tailwind-4-f2a53a?style=for-the-badge&logo=tailwindcss&logoColor=white">
  <img alt="Node.js 24.15+" src="https://img.shields.io/badge/node-%E2%89%A524.15-2e7d57?style=for-the-badge&logo=nodedotjs&logoColor=white">
</p>

<p align="center">
  <b><a href="https://himvoya.resumeiq.workers.dev/">Open the live site</a></b> ·
  <a href="#-features">Features</a> ·
  <a href="#%EF%B8%8F-treks">Treks</a> ·
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-design">Design</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#%EF%B8%8F-deploy-to-cloudflare">Deploy</a> ·
  <a href="#-api">API</a>
</p>

---

**Himvoya** is an India-first travel planner. Browse hand-written guides to 106 destinations, 92 of them in India, from Himalayan treks and heritage railways to Kerala backwaters and tiger reserves, or search any city or town in the world. Each guide comes with photos, a map, a five-day forecast and ideas for what to see, eat and where to stay. Pick a few places and the trip planner sketches the days in between.

It is a React + TypeScript frontend and an API on Cloudflare Workers, storing accounts and trips in Cloudflare D1. One Worker serves both the site and `/api`.

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="The Himvoya home page: a pine-green hero with destination search and photos" width="860">
</p>

## ✨ Features

<table>
<tr>
<td width="50%" valign="top">

### 🧭 India, at your pace
- **92 curated Indian destinations** across six moods: drive & rail, trek & trails, coast, culture, nature and slow living
- **30 mountain treks**, from Triund, Kedarkantha and Hampta Pass to Goecha La, Markha Valley and Kashmir Great Lakes
- Hill towns, heritage cities, beaches and tiger reserves, each colour-coded by mood
- Search **any Indian city or town** beyond the curated set
- Filter by mood, or search by place or feeling

</td>
<td width="50%" valign="top">

### 🌍 The wider world
- **14 international guides** in a separate Foreign Places section
- Worldwide city and town search (Open-Meteo / GeoNames)
- Photos from Wikimedia Commons, with attribution links

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 📍 Guides worth reading
- **About 8 verified photos per guide** (over 800 in all), each credited to its photographer, plus map embeds and a **live five-day forecast**
- Sights, local transport, stay areas, food and nearby escapes
- Best time to visit, language, currency and planning notes

</td>
<td width="50%" valign="top">

### 🗓️ A planner that leaves room
- Dates, budget style, travellers, transport and stay type
- A **day-by-day first draft** of your itinerary
- Drafts save without an account; sign in to keep them

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🔐 Accounts done properly
- Email verification and password reset via [Resend](https://resend.com/)
- Cloudflare Turnstile on sign-up and recovery forms
- PBKDF2-hashed passwords and HttpOnly session cookies

</td>
<td width="50%" valign="top">

### 🛠️ Built to run
- One Cloudflare Worker for the site and `/api`, with D1 storage
- Health check and privacy-friendly analytics
- Mobile layouts, loading/empty/error states and a 404 page

</td>
</tr>
</table>

## 🏔️ Treks

Thirty mountain treks, from weekend walks to high-altitude crossings, each with the route, best season, permits and safety notes.

| Easy to moderate | Moderate | Challenging |
| --- | --- | --- |
| Rishikesh · Shillong & Meghalaya · Triund · Nag Tibba · Prashar Lake · Kheerganga · Chopta & Tungnath · Dzukou Valley · Kalsubai · Chembra Peak | Manali · Kedarkantha · Brahmatal · Dayara Bugyal · Kuari Pass · Hampta Pass · Har Ki Dun · Valley of Flowers · Sandakphu · Kudremukh · Harishchandragad | Kashmir Great Lakes · Tarsar Marsar · Roopkund · Goecha La · Markha Valley · Bhrigu Lake · Kedarnath · Leh & Ladakh · Spiti Valley |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/treks.jpg" alt="Explore India filtered to Trek & trails"><p align="center"><sub><b>Filter by kind of trip</b>: 30 treks</sub></p></td>
<td width="50%"><img src="docs/screenshots/india.jpg" alt="Explore India with search, month and trip-type filters"><p align="center"><sub><b>Filter by month</b>: see what's in season</sub></p></td>
</tr>
</table>

## 📸 Screenshots

<table>
<tr>
<td width="50%"><img src="docs/screenshots/guide.jpg" alt="The Munnar destination guide with gallery, facts and weather"><p align="center"><sub><b>Place guide</b>: gallery, key facts and live weather</sub></p></td>
<td width="50%"><img src="docs/screenshots/planner.jpg" alt="The trip planner with places, pace and a draft itinerary"><p align="center"><sub><b>Trip planner</b>: places first, then the shape of the trip</sub></p></td>
</tr>
<tr>
<td width="50%" align="center" colspan="2">
<img src="docs/screenshots/mobile-home.jpg" alt="Himvoya home on a phone" width="30%">&nbsp;
<img src="docs/screenshots/mobile-guide.jpg" alt="Explore India on a phone" width="30%">
<p align="center"><sub><b>On your phone</b></sub></p>
</td>
</tr>
</table>

## 🎨 Design

A "Himalayan trail" look, defined in [`src/theme.css`](src/theme.css) on top of the base layout in `src/index.css`:

<p>
  <img alt="Pine" src="https://img.shields.io/badge/pine-%23133f37-133f37?style=flat-square">
  <img alt="Prayer-flag yellow" src="https://img.shields.io/badge/prayer_flag-%23f2c230-f2c230?style=flat-square">
  <img alt="Glacier" src="https://img.shields.io/badge/glacier-%231f6e86-1f6e86?style=flat-square">
  <img alt="Ice" src="https://img.shields.io/badge/ice-%23e4eeed-e4eeed?style=flat-square&labelColor=50605c">
  <img alt="Snow" src="https://img.shields.io/badge/snow-%23f6f8f7-f6f8f7?style=flat-square&labelColor=50605c">
</p>

- Deodar pine for structure, glacier blue for links and icons, and prayer-flag yellow kept for actions: search, add to trip, plan.
- One typeface, [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), with its narrow width used for display type. Body text is at least 15–16px.
- A contour-line hero with real destination photos, mood tiles that open Explore pre-filtered, a "good to go this month" row and a three-step guide to planning.
- Explore filters by kind of trip, by text and by travel month (parsed from each guide's best-time note).
- A header trip counter, a working mobile menu, and a planner that asks for places first.

## 🚀 Quick start

```bash
npm install
npm run dev
```

This starts Vite and the API in `wrangler dev` (port 3001) together, with a local D1 database in `.wrangler/`. Open the URL Vite prints. The first run applies the migrations in `migrations/` to the local database.

<details>
<summary><b>⚙️ Configuration</b></summary>

Everything is optional. Set secrets with `npx wrangler secret put NAME` (or in `.dev.vars` for local development):

| Secret | Purpose |
| --- | --- |
| `ROAM_PUBLIC_URL` | Public HTTPS address used in email links (defaults to the request's origin) |
| `RESEND_API_KEY` | Resend key for verification and reset emails |
| `ROAM_EMAIL_FROM` | Verified sender, e.g. `Himvoya <no-reply@your-domain.example>` |
| `ROAM_TURNSTILE_SITE_KEY` | Cloudflare Turnstile site key (public) |
| `ROAM_TURNSTILE_SECRET_KEY` | Turnstile secret |
| `ROAM_ADMIN_TOKEN` | Optional token for `GET /api/admin/analytics` |

Without Resend, new accounts are marked verified at sign-up (there is no way to confirm the address) and password-reset emails are unavailable. With Resend configured, sign-up requires email verification. The security check turns on once both Turnstile keys are set; add the Worker's hostname to the Turnstile widget.

</details>

## ☁️ Deploy to Cloudflare

The site and API deploy as one Worker with [static assets](https://developers.cloudflare.com/workers/static-assets/) and a [D1](https://developers.cloudflare.com/d1/) database, configured in [`wrangler.jsonc`](wrangler.jsonc).

```bash
npx wrangler d1 create himvoya-db      # once; put the returned id in wrangler.jsonc
npm run db:migrate                     # apply migrations to the remote database
npm run deploy                         # build the site and deploy the Worker
```

## 🔌 API

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` (also `/health`) | Checks the server and database; `200` when healthy, `503` when not. Point your uptime monitor here |
| `GET` | `/api/auth/me` | The signed-in account, if any |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Revoke the current session |
| `GET` | `/api/places/search?q=…` | Search worldwide settlements (Open-Meteo Geocoding, GeoNames data) |
| `GET` | `/api/places/photos?q=…` | Destination photos from Wikimedia Commons |
| `GET` | `/api/places/weather?lat=…&lon=…` | Five-day local forecast from Open-Meteo |
| `GET` | `/api/trips/current` | Load the current trip |
| `PUT` | `/api/trips/current` | Create or update it |
| `DELETE` | `/api/trips/current` | Clear it |

<details>
<summary><b>🔒 Security and data</b></summary>

**Sessions and ownership.** Trip requests include an `x-roam-session` UUID generated in the browser, which scopes anonymous drafts. Signed-in trip reads, writes and deletes are scoped to the authenticated user ID in every SQL query. D1 has no row-level security, so the API layer enforces ownership. Account sessions use a separate HttpOnly, Secure cookie, and only a SHA-256 hash of the random session token is stored. Passwords are salted and hashed with PBKDF2-SHA256 (100,000 iterations) through Web Crypto.

**Email and recovery.** With email delivery configured, registration requires email verification. Verification and reset links are single-use tokens stored as hashes; reset links last 1 hour and verification links 24 hours.

**Rate limiting.** Account endpoints allow at most 12 attempts per IP in a 15-minute window. The limiter lives in Worker memory, so each instance keeps its own count; add [Cloudflare rate limiting rules](https://developers.cloudflare.com/waf/rate-limiting-rules/) for a shared limit.

**Analytics and errors.** First-party analytics store daily route counts, not user IDs or IP addresses. React and API errors are grouped by a one-way message digest, route and error type; raw client error messages are not stored. Analytics expire after 365 days and error groups after 90. With `ROAM_ADMIN_TOKEN` set, `GET /api/admin/analytics` accepts it in the `x-roam-admin-token` header from a trusted environment. Never put this token in the frontend.

**Backups.** D1 keeps [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) point-in-time recovery for the last 30 days. Use `npx wrangler d1 export himvoya-db --remote --output backup.sql` for an off-site copy.

</details>

## 🧱 Project structure

```text
worker/index.js                 Cloudflare Worker: API routes, D1 storage, auth
migrations/                     D1 schema
wrangler.jsonc                  Worker, static assets and D1 configuration
src/App.tsx                     Routes, original destination data, explore pages and trip planner
src/data/more-india-places.ts   Treks, hill towns, cities, coast and wildlife guides
src/data/place-photos.ts        Verified, credited photos for every guide
src/theme.css                   Himalayan trail theme layered over index.css
src/lib/seasons.ts              Turns best-time notes into months for the month filter
src/components/                 Home page, guides, auth, onboarding, header, legal pages
scripts/screenshots.mjs         Regenerates the README screenshots
scripts/check-photos.mjs        Checks every guide photo loads
```

## 📝 Notes

Every guide photo is from Wikimedia Commons and was checked by eye to show the right place. Each one is credited with its title, author and license in the guide. `src/data/place-photos.ts` lists them all, and `node scripts/check-photos.mjs` confirms they load. Searched destination photos also come from Wikimedia Commons. Worldwide search covers GeoNames cities and towns, not every attraction or live travel inventory. Himvoya creates planning drafts. It does not book flights, accommodation or tours.
