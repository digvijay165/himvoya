<p align="center">
  <a href="https://himvoya.resumeiq.workers.dev/"><img src="docs/banner.svg" alt="Himvoya: plan India the scenic way" width="100%"></a>
</p>

<h3 align="center">Hand-written guides to 92 places in India, 30 mountain treks,<br>live weather and a trip planner that sketches the days for you.</h3>

<p align="center">
  <a href="https://himvoya.resumeiq.workers.dev/"><img alt="Open the live site" src="https://img.shields.io/badge/open_the_live_site-%E2%86%97-f2c230?style=for-the-badge&labelColor=133f37"></a>
</p>

<p align="center">
  <img alt="Cloudflare Workers" src="https://img.shields.io/badge/Cloudflare_Workers-133f37?style=flat-square&logo=cloudflareworkers&logoColor=f2c230">
  <img alt="Cloudflare D1" src="https://img.shields.io/badge/D1-133f37?style=flat-square&logo=cloudflare&logoColor=f2c230">
  <img alt="React 19" src="https://img.shields.io/badge/React_19-133f37?style=flat-square&logo=react&logoColor=f2c230">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-133f37?style=flat-square&logo=typescript&logoColor=f2c230">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_4-133f37?style=flat-square&logo=tailwindcss&logoColor=f2c230">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-133f37?style=flat-square&logo=vite&logoColor=f2c230">
</p>

<p align="center">
  <a href="#what-you-can-do">Features</a> ·
  <a href="#a-look-around">Screenshots</a> ·
  <a href="#thirty-treks">Treks</a> ·
  <a href="#design">Design</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#%EF%B8%8F-deploy-to-cloudflare">Deploy</a> ·
  <a href="#-api">API</a>
</p>

<br>

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="The Himvoya home page: a pine-green hero with destination search and photos of Ladakh, Varanasi and the Kerala backwaters" width="100%">
</p>

## What you can do

<table>
<tr>
<td width="33%" valign="top">

**🧭 Find the right place**

Browse 92 Indian guides by kind of trip (trek, drive & rail, coast, culture, nature, slow living) and by the month you're travelling. Or search any city or town in the world.

</td>
<td width="33%" valign="top">

**📍 Read an honest guide**

About 8 credited photos per guide, a map, a live five-day forecast, what to see and eat, where to stay, nearby escapes, and when to go.

</td>
<td width="33%" valign="top">

**🗓️ Sketch the days**

Add places to your trip, pick dates, budget and pace, and get a day-by-day first draft. It saves without an account; sign in to keep it across devices.

</td>
</tr>
</table>

## A look around

<table>
<tr>
<td width="50%"><img src="docs/screenshots/explore.jpg" alt="Explore India filtered to Trek & trails, with search, month and trip-type filters"></td>
<td width="50%"><img src="docs/screenshots/guide.jpg" alt="The Munnar guide with a photo gallery, key facts and live weather"></td>
</tr>
<tr>
<td align="center"><sub><b>Explore India.</b> Filter by kind of trip, text or travel month</sub></td>
<td align="center"><sub><b>Place guide.</b> Gallery, key facts and the live forecast</sub></td>
</tr>
<tr>
<td width="50%"><img src="docs/screenshots/planner.jpg" alt="The trip planner with places, pace and a draft itinerary panel"></td>
<td width="50%"><img src="docs/screenshots/world.jpg" alt="Places beyond India, with a worldwide city search"></td>
</tr>
<tr>
<td align="center"><sub><b>Trip planner.</b> Places first, then the shape of the trip</sub></td>
<td align="center"><sub><b>Around the world.</b> 14 guides and a search for any town</sub></td>
</tr>
</table>

<p align="center">
  <img src="docs/screenshots/mobile-home.jpg" alt="Himvoya home on a phone" width="30%">&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-explore.jpg" alt="Explore India filtered to July on a phone" width="30%">&nbsp;&nbsp;
  <img src="docs/screenshots/mobile-guide.jpg" alt="The Munnar guide on a phone" width="30%">
</p>
<p align="center"><sub>Built for phones too: a real menu, thumb-sized filters and full guides.</sub></p>

## Thirty treks

From weekend walks to high-altitude crossings, each with the route, best season, permits and safety notes.

| Easy to moderate | Moderate | Challenging |
| --- | --- | --- |
| Rishikesh · Shillong & Meghalaya · Triund · Nag Tibba · Prashar Lake · Kheerganga · Chopta & Tungnath · Dzukou Valley · Kalsubai · Chembra Peak | Manali · Kedarkantha · Brahmatal · Dayara Bugyal · Kuari Pass · Hampta Pass · Har Ki Dun · Valley of Flowers · Sandakphu · Kudremukh · Harishchandragad | Kashmir Great Lakes · Tarsar Marsar · Roopkund · Goecha La · Markha Valley · Bhrigu Lake · Kedarnath · Leh & Ladakh · Spiti Valley |

## Design

A "Himalayan trail" look, defined in [`src/theme.css`](src/theme.css) on top of the base layout in `src/index.css`.

| | Colour | Used for |
| --- | --- | --- |
| <img src="https://img.shields.io/badge/-%20%20%20%20%20%20-133f37?style=flat-square" alt=""> | Deodar pine `#133f37` | Structure: header states, hero, itinerary panel |
| <img src="https://img.shields.io/badge/-%20%20%20%20%20%20-f2c230?style=flat-square" alt=""> | Prayer-flag yellow `#f2c230` | Actions only: search, add to trip, plan |
| <img src="https://img.shields.io/badge/-%20%20%20%20%20%20-1f6e86?style=flat-square" alt=""> | Glacier blue `#1f6e86` | Links, icons and focus rings |
| <img src="https://img.shields.io/badge/-%20%20%20%20%20%20-e4eeed?style=flat-square" alt=""> | Ice `#e4eeed` | Panels and quiet surfaces |
| <img src="https://img.shields.io/badge/-%20%20%20%20%20%20-f6f8f7?style=flat-square" alt=""> | Snow `#f6f8f7` | Page background |

- **One typeface**, [Bricolage Grotesque](https://fonts.google.com/specimen/Bricolage+Grotesque), with its narrow width for headlines. Body text is 15–17px, in sentence case.
- **Contour lines** from trekking maps behind the hero; real destination photos instead of stock illustration.
- **Small, useful touches:** a trip counter in the header, shareable filtered links (`#/places?mood=Coast`, `?month=7`), and a planner that asks for places first.

## 🔐 Accounts and hosting

- One Cloudflare Worker serves the site and `/api`, with accounts and trips in D1
- PBKDF2-hashed passwords, HttpOnly session cookies, rate-limited sign-in
- Optional email verification and reset via [Resend](https://resend.com/), and Cloudflare Turnstile on forms
- Health check and privacy-friendly analytics (no user IDs or IP addresses)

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
scripts/check-photos.mjs        Checks every guide photo loads
```

## 📝 Notes

Every guide photo is from Wikimedia Commons and was checked by eye to show the right place. Each one is credited with its title, author and license in the guide. `src/data/place-photos.ts` lists them all, and `node scripts/check-photos.mjs` confirms they load. Searched destination photos also come from Wikimedia Commons. Worldwide search covers GeoNames cities and towns, not every attraction or live travel inventory. Himvoya creates planning drafts. It does not book flights, accommodation or tours.
