# KiteCab: project overview and handoff

KiteCab (kitecab.com) is a taxi and cab booking business in **Chhattisgarh plus Nagpur**. Its main cities are Raipur, Bilaspur, Durg, Bhilai and Raigarh. The site is being rebuilt from scratch in this folder. Read this file first, then plan.

> A copy of this file is kept as `CLAUDE.md` in **both** repos, so it survives on GitHub. When you change one, update all three: `D:\web\kitecab\CLAUDE.md`, `kitecab-frontend/CLAUDE.md` and `kitecab-backend/CLAUDE.md`.

## About the user (owner/dev)
- Writes in Hinglish and casually ("bro", "okkie"). Reply in short, simple Hinglish with clear steps. When asked "mere side se kya karna hai", give a numbered list with no jargon.
- The client is premium (a "2L" project), so UI/UX must look professional, clean and modern, never "massy" or cluttered.
- Usually gives broad permission ("sab krdo"), but **secrets stay out of chat** (see Rules).

## Folder layout
| Path | What |
|---|---|
| `D:\web\kitecab\kitecab-frontend` | **New site.** Angular 21, static prerender plus admin panel. GitHub `aaditya890/kitecab-frontend`, branch `main` |
| `D:\web\kitecab\kitecab-backend` | **New API.** Vercel serverless functions plus Supabase SQL migrations. GitHub `aaditya890/kitecab-backend`, branch `main` |
| `D:\web\kitecab\_backup` | Data export of the live DB (2026-09-24) used to seed dev. Contains customer data, so never commit it. |
| `D:\web\Build-In-Angular\Kitecab_Taxi_Service\KiteCab` | **OLD live site** (Angular 17, on AWS S3/CloudFront). Runs on port 4200. Don't modify it. |
| `D:\web\Build-In-Angular\Kitecab_Taxi_Service\kitecab-whatsapp-api` | OLD WhatsApp/MSG91 relay API (Vercel), still used by the live site. |

## Rules (always)
1. **Never touch the LIVE Supabase project `zakyzpxuqdkhrrhgwccn`.** All dev work goes to the dev project `bnpxmvbylebxjgbuxihe` (Seoul region).
2. **Secrets** (Supabase secret key, Razorpay key secret and webhook secret, MSG91 authkey, IP salt):
   - They live only in `kitecab-backend/.env` (gitignored) and in Vercel env vars.
   - Never print them, never put them in chat, `.env.example` or commits, and never type them into web pages.
   - When pushing to Vercel, pipe values from `.env` without echoing them.
3. **AWS (S3/CloudFront) deploy of the new frontend is NOT done yet.** The user will decide when, because the main site lives there. Don't deploy it unasked.
4. **Keep these unchanged, byte for byte:**
   - Google tags: AW-17814447196, conversion label `AW-17814447196/8BPHCL3KuNMbENzIy65C` (Check-Price), G-F0DRP723DL, G-T836ZN3ZW3, GTM-53VC3R5Q. They lazy-load on first interaction or after 3.5s.
   - MSG91 integrated number 919009611602.
   - Invoice PDF layout: invoice no = booking id + 5125.
   - Public URLs of the home and policy pages.
5. **Testing safety:**
   - Put "TEST" in the name of any test booking.
   - Stub `gtag`/`dataLayer` during automated tests so no fake Ads conversions fire.
   - Never pay a payment link.
   - Cancel test bookings afterwards.
6. **Ports:** the old site runs on 4200, the new frontend on **4201**, the local API on **3000**.
7. Commit messages are plain English. Only commit or push when the user wants it (they generally do want work pushed to `main`).

## Architecture
```
Browser ──► kitecab-frontend (static prerendered HTML on S3/CloudFront later)
   │            ├─ public pages: home, /taxi/<from>-to-<to>, /taxi-service/<town>, city pages, policies
   │            └─ /kc-admin-0 (admin panel; was /admin until 2026-12-10. Supabase Auth login, data via RLS + RPCs)
   └─► kitecab-backend on Vercel  https://kitecab-backend.vercel.app/api
            ├─ POST /booking   create booking (RPC create_booking), reply fast, then payment link + WhatsApp in waitUntil
            ├─ GET  /pay-link  ?id&t  (HMAC pay-token) → {status: preparing|ready|paid, paymentLink}
            ├─ POST /enquiry   save lead with quoted_fare
            ├─ GET  /catalog   locations/fares (CDN cache 60s)
            ├─ POST /razorpay-webhook  (signature checked)
            └─ POST /admin/resend  admin actions: customer-whatsapp, admin-whatsapp, new-payment-link, driver-whatsapp, cancel-payment-links
                     │
                     ├─ Supabase dev project bnpxmvbylebxjgbuxihe (Postgres, RLS, is_admin()/is_staff())
                     ├─ Razorpay payment links (advance payment)
                     └─ MSG91 WhatsApp: owner's emoji templates (admin_enquiry, admin_booking_enquiry, customer_booking_enquiry, …) since 2026-11-28; see docs/whatsapp-templates-v2.md
```

### Frontend (`kitecab-frontend`)
- **Stack:**
  - Angular 21: zoneless, signals, OnPush.
  - Tailwind 4, self-hosted Poppins font.
  - `outputMode: static` with prerender. ~879 pages are built.
  - `@defer (hydrate never)` is used for heavy static sections.
  - Angular Material was removed. Budget warning is at 440 kB.
- **Commands:**
  - `npx ng serve --port 4201` runs the dev server.
  - `npm run build` builds the site and then the sitemap.
  - `npm test` runs 15 tests.
  - `npm run build:data` (python `scripts/build-catalog.py`) rebuilds SEO data from the CSV.
  - `npm run build:data:db` (`scripts/sync-fares.mjs`) rebuilds it from the DB.
- **Environments:**
  - `src/environments/environment.ts`: prod `apiUrl` is `https://kitecab-backend.vercel.app/api`.
  - Dev environment: `apiUrl` is `http://localhost:3000/api`.
  - `environment.common.ts` holds the Supabase URL and the publishable (public) key.
- **SEO data** in `src/app/data/`:
  - `seo-routes.json`: compact rows `[from, to, km, hatch, sedan, suv]`, 780 route pages.
  - `towns.json`: 77 town pages.
  - `popular-routes.json` and `place-stats.json`.
  - `places.ts` has the hand-written city info.
  - `route-content.ts` has the per-route copy (per-km rate, round-trip estimate).
- **SEO extras:**
  - Sitemap priorities: home 1.0, big cities 0.9, popular routes 0.8, towns 0.7, other routes 0.6.
  - JSON-LD: LocalBusiness, TaxiService AggregateOffer, BreadcrumbList, FAQPage.
  - OG image: `public/assets/og-kitecab-2.jpg` (1200×630, phone +91 62636 76216; renamed on 2026-12-10 so WhatsApp/Facebook drop the old preview with 9009611602). `og-kitecab.jpg` holds the same new image for old shares.
- **SEO goal:** rank #1 in Chhattisgarh and Nagpur for taxi and route searches, beating **CoreCab (core-cab.com)** and **Rahul Travels**. Their sitemaps were studied, and we cover more routes and towns with real fares.
- **Booking widget** (`features/booking/booking-widget.*`, `shared/.../place-input.component.ts`):
  - Uber-style route card with a swap button.
  - Confirmation shows in ~2s.
  - After that it polls `/pay-link` and shows "Preparing your secure payment link…".
- **Header:** mobile right-side drawer with icon tiles (`layout/site-header.component.ts`, `core/config/navigation.ts`).
- **Admin** (`src/app/admin/`):
  - Dark sidebar layout.
  - Pages:
    - dashboard (Needs attention, KPIs, conversion ring)
    - enquiries/leads CRM (tabs, follow-ups, side panel)
    - bookings list and detail (assign driver, resend WhatsApp, new link, cancel → cancels unpaid links)
    - new booking (custom city picker)
    - customers, payments, activity log, staff & performance, drivers & cars, routes & fares, locations, rental & round trip, settings
  - Shared UI in `admin/ui/`:
    - `kc-contact`: call/WA/copy, with a `[compact]="true"` mode for tables.
    - `kc-badge`.
    - `kc-pager`.
  - Admin CSS classes live in `src/styles.css`: `kc-adm-card/btn/btn-primary/input/table/chip/chip-on/h1/label`.
  - **List-page style to follow** (as in `bookings-list.component.ts`):
    - Status chips on top.
    - One filter bar card (search with icon plus grey filled controls).
    - At most ~6 compact columns, no horizontal scroll at 1280px.
    - Clickable rows.
    - Quiet compact contact buttons.
    - Pill tags for dates and states.

### Backend (`kitecab-backend`)
- **Stack:** TypeScript Vercel functions, `route()` wrapper, zod validation, `waitUntil` for after-reply work. Region `bom1` (`vercel.json`), maxDuration 15s.
- **Commands:**
  - `npm run api`: local runner on :3000 (`scripts/local-api.mts`).
  - `npm test`: 22 tests.
  - `npm run typecheck`.
- **Use npm, not pnpm.** `package-lock.json` is the source of truth. Someone once ran pnpm and broke esbuild versions, which was fixed with `npm ci`. The stray untracked `pnpm-lock.yaml` and `pnpm-workspace.yaml` are not ours, and `.vercelignore` excludes them.
- **`lib/`:**
  - `booking.ts`: `createBooking` via the RPC, and `preparePayment`.
  - `pay-token.ts`: HMAC of `pay:<id>` with `env.ipSalt`, 24 characters.
  - `pricing.ts`: the server computes fares, the client never does.
  - `whatsapp.ts`: `kc_*` templates.
  - Also: `razorpay.ts`, `rate-limit.ts`, `admin-auth.ts`, `env.ts`.
- **SQL:** `supabase/migrations/001…011`, all applied on the dev project.

  | Migration | What it adds |
  |---|---|
  | 007 | admin_stats |
  | 008 | CRM, staff role, follow-ups, activity_log |
  | 009 | lead_counts due fix |
  | 010 | staff converted count |
  | 011 | `create_booking(jsonb, jsonb)` security definer, revoked from public/anon/authenticated |
  | 012 | dashboard top routes leave out cancelled bookings |
  | 013 | `bookings.co_passengers` (other travellers, one name per line; admin only, printed under the customer's name on the invoice) |

  Combined setup and rollback scripts were built with `build-setup.py` → `setup_v2.sql` and `rollback_v2.sql`. Dev-only helpers are in `supabase/dev/`.
- **Deploy:** Vercel project `aaditya890s-projects/kitecab-backend`, linked to GitHub, so **a push to `main` auto-deploys**. Manual deploy: `npx vercel@48 deploy --prod --yes`.
  - Env vars are set for production and preview: SUPABASE_URL, SUPABASE_SECRET_KEY, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, MSG91_AUTH_KEY, ALLOWED_ORIGINS (kitecab.com, www, localhost:4200/4201), IP_HASH_SALT.
  - WHATSAPP_TEST_NUMBER is intentionally unset.
- **Verified live (2026-11-10):**
  - `/api/catalog` 200 with CORS.
  - Bad pay-token → 404.
  - Admin without login → 401.
  - Webhook without signature → 401.

### Data facts
- Booking ids continue from **999970** (old max was 999969).
- Dev DB is seeded from the backup: 2851 bookings, 1660 customers, 1255 routes, plus enquiries and payments.
- Test bookings #999972–#999976 exist in dev. #999973 and #999974 are cancelled. #999972 is the user's own test and is still open, with an unpaid link.

## Status / TODO (as of 2026-12-03, night)
**Done:**
- Full rebuild of the site, admin panel and API.
- Backend live on Vercel with keys set.
- MSG91 kc_* templates approved.
- Booking speed fix: 5.3s → 2.0s.
- SEO pages and sitemap.
- Premium admin dashboard, bookings list and enquiries list redesign.

**Done 2026-11-28:** all remaining admin pages now use the bookings-list style:
- Customers (sort chips, side panel with trips + "New booking"), Payments (status chips with counts, copy pending link), Activity log (grouped by day, action pills), Routes & fares, Locations (on/off switches, featured star), Drivers & cars (summary tiles, expiry pills), Staff (6 columns), Rental & round trip (Save enabled only after a change, live example), Settings.
- New shared UI in `admin/ui/`: `kc-search`, `kc-page-head`, `kc-export`. New CSS in `styles.css`: `kc-adm-filter/cell-input/pill/switch/switch-on/card-head`.
- Built, 15 tests pass. Checked in the browser at 1280px: no horizontal scroll on any admin page (Drivers/Cars now stack below 2xl).
- Enquiries tabs cut to 5: Call now, New, Interested (= follow_up), Not interested (+ wrong numbers), All. Booked leads are under All.
- Booking detail: repeated timeline rows fold into one with ×N; old cancelled/expired payment links are folded behind "+ N old links".
- `setup-kitecab.bat` in the root: installs Node 22 if missing, `npm install` in both repos (lock files were out of sync, so not `npm ci`), then starts the local API (3000) and `ng serve` (4201). `start-kitecab.bat` only starts both, no install. In dev the admin buttons (resend WhatsApp, links) need the local API on 3000.
- Env check 2026-11-28: backend `.env` has all keys, Supabase = dev project, Razorpay = LIVE keys, WHATSAPP_TEST_NUMBER empty.
- WhatsApp test 2026-11-28 against the Vercel backend: enquiry #7646, TEST bookings #999978 (6267363477) and #999979 (9981271327), both got rzp.io links. MSG91 accepted kc_enquiry_admin, kc_booking_admin, kc_booking_customer and kc_driver_assigned (sender 919009611602). Both test bookings were cancelled with their Razorpay links; admin numbers were restored afterwards. On 2026-11-28 the owner removed 918963952633 everywhere (Settings, 001 seed, setup_v2, lib/db.ts defaults) and added 919981271327 in Settings; admin numbers now: 918187962796, 916263676216, 919981271327.

**Also done 2026-11-28 (second round):**
- WhatsApp: code switched from kc_* to the owner's emoji templates (he prefers them). Mapping in `kitecab-backend/docs/whatsapp-templates-v2.md`. New `kc_driver_details` submitted to Meta; when approved set `DRIVER_TEMPLATE` in `lib/whatsapp.ts`. Backend 22 tests pass. **Not deployed** (not pushed), so Vercel still sends kc_*.
- Admin lists: every row is a separate white card with a soft shadow on a grey tray (CSS in `styles.css`, `.kc-adm-table`, row states `kc-row-on` / `kc-row-dirty`).
- Invoice PDF: right-aligned amounts, zebra rows, extra note, thank-you + help banner, rental layout fix. Invoice no. formula unchanged.
- Vercel env: all 8 keys present for Production + Preview, same names as `.env`.

**Also done 2026-11-28 (third round):**
- Routes/fares synced from LIVE (read-only) into dev: 1291 routes, 0 differences (36 added, 6 repriced, 3 new places: Amravati (MH), Lanjigarh (OD), Surat (GJ)). Live has a bug: Raipur <-> Pamgarh SUV = Rs 130 (copied as-is, fix in Routes & fares). Rentals already matched.
- Migration `012_dashboard_top_routes.sql` (top routes leave out cancelled bookings), applied on dev; add it to setup_v2.sql (`python supabase/build-setup.py`).
- Dashboard conversion capped at 100%. Customer initials ignore brackets. City picker (shared with the website): Enter picks the highlighted/first city instead of submitting the form.
- Full admin test round on dev: every tab, office booking #999980 (cancelled), lead note on #7646.
- Office guide doc (tab-wise, Hinglish): https://claude.ai/artifact/GMivDrxXxLuL7BE4xVMNxX

**Done 2026-12-03:**
- `kc_driver_details` approved; `DRIVER_TEMPLATE` switched to it.
- New fallback `kc_booking_confirm` (no pay link, for bookings with 0 advance; replaces `kc_booking_received`, which had the old call number and could not be edited while pending). Status **pending**. Until approved, a 0-advance booking sends no customer WhatsApp (MSG91 rejects it).
- Contact number on the site, invoice and template call buttons is now **+91 6263676216** (`site.config.ts`, Settings `support_phone`, seeds). MSG91 sender stays 919009611602. `kc_driver_details` call button edited → back in Meta review; driver WhatsApps fail until it is approved again. Owner's `customer_*` templates still have "Need Help ?" → 9009611602.
- Dev build (`environment.development.ts`) now uses the Vercel API, because the built-in browser pane cannot reach localhost:3000. `start-api.bat` runs only the local API (uses `npm.cmd`, PowerShell blocks `npm.ps1`).
- Double-click guards: `/booking` returns the same booking if mobile/route/date/type/car repeat within 2 min (`recentDuplicate`); `new-payment-link` reuses a pending link made <60s ago; admin toast `run()` is single-flight; website widget ignores a second submit.
- Office booking (admin "New booking") now auto-sends like the website: admin alert + payment link to the customer (or `kc_booking_confirm` when advance is 0). Field order: Name, Mobile, Email, Passengers, then date/time.
- Booking detail: "WhatsApp messages" box shows ✓ Sent / Not sent yet for customer and admins (from activity_log `action='whatsapp'`); every resend asks "already sent… send again?"; driver card shows if details were sent.
- Admin numbers (final, owner 2026-12-08): 916263676216, 918187962796, 918085329984 — in Settings, `lib/db.ts` default and the SQL seed. (918963952633 and the test number 919981271327 removed.)
- Testing places `testingPickup` → `testingDrop` exist in dev at Rs 5 (all cars). Remove them before launch.
- Razorpay new webhook created by the owner (old one kept until launch).
- Root `git-check.bat` writes `git-report.txt` (uses `git -c safe.directory=…` because the repo folders are owned by an old Windows user); `git-push.bat` commits and pushes both repos without `.env`, pnpm files or `.claude/`.
- Backend 23 tests pass; frontend build + 15 tests pass.

**Done 2026-12-03 (evening) — home page, header, hero:**
- Home redesign (`features/home/*`): light hero (headline, booking card, numbers strip: routes / towns / 24×7 / advance %); on phones the form and numbers fit the first screen (form top ≈ 263px at 390×844). Service cards with icons and "from ₹" (one way uses `CHEAPEST_FARE`, airport uses `placeStats('Raipur Airport')`), city cards with route counts, car cards, "why KiteCab" cards next to the SEO text. H1, H2s, internal links, FAQ and JSON-LD kept.
- Booking card search step: pickup, drop, mobile (and package / waiting / km) are separate filled fields (`.kc-box`, `.kc-box-error` in `styles.css`); `+91 |` prefix. Later steps unchanged.
- Header: desktop "24×7 booking + number" block and yellow "Book a cab" (`/#book`); phones: WhatsApp, Call, menu (40px), logo 42px, all centred on one line; WhatsApp icon hidden below 360px. "Cab" in the logo is gold everywhere (`logo.component.ts`).
- Animated road under the header (`.kc-road*` in `styles.css`): two side-view taxis with "KC", spinning wheels, headlight; far lane smaller/dimmer. Folds away after scrolling; static for reduce-motion.
- Phone bottom Call/WhatsApp bar (`mobile-action-bar.component.ts`): hidden at the top of every page, shows only after scrolling past `#book` (or 320px on pages without it). Floating WhatsApp button on md+ screens.
- Contact page no longer overflows on phones; footer email breaks before "@".
- Checked: prod build (879 prerendered, sitemap 878 URLs), 15 frontend + 23 backend tests, typechecks, no runtime errors and no sideways scroll on 14 public pages at 320/360/390/768/1280px. Check Price still pushes `conversion` with `AW-17814447196/8BPHCL3KuNMbENzIy65C` (tested with Google scripts blocked). Initial bundle 472 kB (budget 440).

**Next UI task (owner asked, 2026-12-03 night):** on phones, replace the full-width bottom Call/WhatsApp bar with a small, friendly floating Call + WhatsApp button pair that appears after a little scroll (same show-after-form logic as now in `mobile-action-bar.component.ts`; keep the `click_call` / `click_whatsapp` GA events).

**Menu not opening on localhost:4201 (2026-12-03 night):** the dev server showed NG0500 hydration mismatches (old header/footer markup cached after many hot edits), which stop the page from responding. The production build has no hydration errors and the menu opens (checked on /, a route page and /contact-us). Fix: restart `ng serve`, then re-check the menu.

**Production DB decision (2026-12-08):** the owner chose to launch on the current project `bnpxmvbylebxjgbuxihe` (KITECAB_TAXI_SERVICE, Seoul). A new Mumbai project was not possible: the free plan allows 2 projects and both slots are used (live `kitecab` + this one). The live project was NOT paused (the old site still runs on it). On 2026-12-08 all bookings, enquiries, customers, payments, follow-ups, status history and booking/enquiry activity were cleared (same as `supabase/dev/clear_old_bookings.sql`). Kept: 205 places, 1,293 routes (incl. testingPickup/testingDrop at Rs 5), 4 rental packages, 6 round-trip rates, settings, admin login, test driver Rahul + car CG10BG9999. Next booking id would be 999988 — on launch day set the sequence above the live site's latest booking id so invoice numbers never repeat, and delete the testing places/routes and the test driver/car. `setup_v2.sql` was rebuilt to include migration 012.

**LAUNCHED 2026-12-08 (~23:10 IST) — kitecab.com runs the new site:**
- Production DB = `bnpxmvbylebxjgbuxihe` (KITECAB_TAXI_SERVICE, Seoul). Cleared of all test bookings/enquiries/customers/payments; booking id sequence set so the first new booking is **1002001** (old site ids were max+1 from 999969, so new ids stay clear of them). Settings: admin numbers 916263676216, 918187962796, 918085329984; support_phone +916263676216.
- Old live Supabase project `zakyzpxuqdkhrrhgwccn` was **paused by the owner** (restorable for ~90 days). Old Razorpay webhook (kitecab-whatsapp-api) deleted by the owner; only `https://kitecab-backend.vercel.app/api/razorpay-webhook` remains.
- AWS (account 120569631821): files uploaded by the owner to S3 bucket `kite-cab`, prefix `kite-cab-ui-app/` (old SPA files left in place, harmless). CloudFront distribution `E26DDCQFZXVD5I` (kitecab.com, REST S3 origin, no OAC):
  - New CloudFront Function `kitecab-index-rewrite` (cloudfront-js-2.0, viewer request on Default (*)): appends `index.html` to `/folder/` and to paths without a file extension, so prerendered pages like `/taxi/raipur-to-bilaspur` work.
  - Custom error responses: 403 and 404 → `/index.csr.html`, HTTP 200, TTL 0 (admin and unknown URLs render client-side).
  - Invalidation `/*` done. The staging distribution `E2N5KTVS115VDO` was not touched.
  - Redeploy = `npm run build` → upload `dist/kitecab-frontend/browser/*` to `s3://kite-cab/kite-cab-ui-app/` → invalidate `/*`.
- Route 53 zone `kitecab.com` (Z098043191JBBNTFZU17): added a second value to the apex TXT record, `google-site-verification=_HXSaCO-pYr71N5bBOeQwtOryKoUtiVkVmPejVg_CaE` (the old `8hJAChEV…` value kept). Search Console domain property verified; `sitemap.xml` (878 URLs) submitted — first status "Couldn't fetch" is normal, recheck next day.
- Checked live: all public pages 200 with correct titles, sitemap/robots/favicon/OG image OK, /admin shows the login page, catalog loads from Vercel, no console errors.
- `index.html` now has a `meta keywords` tag (Chhattisgarh taxi terms); Google tag block unchanged.

**Go-live checklist (in order):**
1. Push frontend + backend to `main` (backend push auto-deploys Vercel with the new templates).
2. Test the new templates once: `start-kitecab.bat`, make a TEST booking on localhost:4201, check WhatsApp, cancel it.
3. Payment flow end to end (webhook + paid messages) is untested: owner pays a small TEST link himself, or use Razorpay test keys.
4. Decide the production DB (new Mumbai project?), run `setup_v2.sql` + `012`, import fresh live data, set Settings (admin numbers, sender, namespace, advance %), staff logins.
5. Rotate keys (Razorpay secret, MSG91 authkey, Supabase secret) → `.env` + Vercel (Production and Preview) → redeploy.
6. Launch day: Razorpay webhook to the new URL and remove the old one; `npm run build:data:db`, `npm run build`, S3 upload + CloudFront settings, invalidate.
7. After launch: cancel test booking #999972; delete testingPickup/testingDrop; bundle is 452 kB vs 440 kB budget.

**Enquiries redesign:** checked in the browser at 1280px on 2026-11-28, no horizontal scroll.

**User must do:**
- **Razorpay webhook:**
  - URL: `https://kitecab-backend.vercel.app/api/razorpay-webhook`
  - Secret: the `RAZORPAY_WEBHOOK_SECRET` from `.env`
  - Events: `payment_link.paid`, `payment_link.expired`, `payment_link.cancelled`
  - Keep the OLD webhook until launch day, then remove it, or customers get double WhatsApps.
- Rotate the leaked keys (Razorpay live secret, MSG91 authkey, old Supabase service key) around **December**, then update `.env` and the Vercel env vars.

**Later (ask the user first):**
- AWS S3/CloudFront deploy of the new frontend (this is the launch).
- Decide the production DB for launch (new project, maybe Mumbai region) and the booking id sequence.
- Staff user accounts.
- Cancel test booking #999972.

## Update 2026-12-10
- **Admin panel moved to `/kc-admin-0`** (login `/kc-admin-0/login`). `/admin` no longer exists (shows the site 404). The backend API path `/api/admin/resend` is unchanged. robots.txt still lists only the old `/admin`; the new path is deliberately not advertised (admin pages set `noindex`).
- **Number 9009611602 is MSG91-only** (sender / super admin). It must not appear anywhere customers see. The last place was the share image, now `og-kitecab-2.jpg` with 62636 76216. On 2026-12-10 the "Need Help ?" call button of `customer_booking_enquiry` and `customer_local_rental_enquiry` was changed to 6263676216 (both went back to Meta review); no MSG91 template uses 9009611602 any more.
- **Co-passengers:** migration 013 (applied on production `bnpxmvbylebxjgbuxihe`). New booking and Edit trip have "Other passengers"; the booking page and the invoice list them one per line under the customer's name, same style, no "With" (invoice: up to 4 names).
- **Booking widget:** customers may type any pickup/drop (village not in our list). Check price always saves the enquiry (admin WhatsApp + lead, Ads conversion as before); with no fixed fare it shows "Thanks, we've got your request … our team will call you" with Call/WhatsApp buttons. Known places are matched case-insensitively ("raipur" → "Raipur").
- Also on 2026-12-09/10: admin loaders (top bar + skeleton rows), full booking edit (time picker, waiting-time list), delete for bookings (any, paid payment rows kept) and leads, change-password card in Settings, 270 + 87 legacy bookings (pickup Oct 2026 – launch) imported with their old ids and 284 payments, 7 unused MSG91 templates deleted (8 in use remain).
