# Customer Platform — Waitlist Launch Announcement Phase 2 Report

Date: 2026-12-18  
Repository: `/home/codedrill/dutt/customer-platform`  
Branch (unchanged): `waitlist-integration-2027`  
HEAD (unchanged): `96b3d962dabc48a4e4a77fef03aa14ffd439930b`

## Final Verdict

**`HOMEPAGE ANNOUNCEMENT IMPLEMENTED — VALIDATION PASSED`**

## 1. Files Changed and Why

### Implemented changes

| File                                                          | Change   | Why                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/home/components/LaunchAnnouncement.tsx`                  | Created  | New prominent homepage launch announcement section. Reuses `WAITLIST_DISPLAY_COPY` and `WAITLIST_PATH`, renders the required dates/promotion/cutoff/eligibility wording, and provides an accessible `Join the Waitlist` link to `/waitlist`. Contains no registration form, API client, or client-side eligibility logic. |
| `src/home/components/Home.tsx`                                | Modified | Imports and renders `<LaunchAnnouncement />` between `<Hero />` and `<HowItWorks />` on the public homepage.                                                                                                                                                                                                              |
| `next.config.ts`                                              | Modified | Adds a narrowly scoped non-production CSP `connect-src` exception for one configured HTTP loopback API origin (`localhost`, `127.0.0.1`, or `::1`), derived from `NEXT_PUBLIC_API_BASE_URL`. Production CSP remains unchanged. Exports pure helpers for testing.                                                          |
| `src/lib/security/security-headers.test.ts`                   | Updated  | Adds CSP tests covering local HTTP loopback origins, loopback IP/IPv6 support, production exclusion, and rejection of non-loopback/non-HTTP/HTTPS/malformed origins. Existing security header assertions retained.                                                                                                        |
| `src/home/components/LaunchAnnouncement.test.ts`              | Created  | Tests the announcement’s required launch/promotion/cutoff wording, eligibility disclaimer, semantic heading/label relationship, accessible `Join the Waitlist` link to `/waitlist`, and absence of a duplicate registration form/inputs.                                                                                  |
| `docs/customer-waitlist-launch-announcement-phase2-report.md` | Created  | This required Phase 2 report.                                                                                                                                                                                                                                                                                             |

### Explicitly preserved / not modified

- Existing `/waitlist` route, `src/waitlist/**`, registration form behavior, Waitlist API client, and backend files were not changed.
- No second registration form or API integration was introduced.
- `src/waitlist/waitlistCopy.ts` was reused as-is; no contradictory dates/pricing were introduced.
- `src/app/globals.css` was not modified and retains its exact original SHA-256 and existing uncommitted reduced-motion change.
- `.env.local`, `.env.local.example`, `.env.production.example`, and all other `.env*` files were not modified or read for this report.
- Backend configuration was not changed.

## 2. Homepage Announcement Placement and Behavior

**Placement:** `src/home/components/Home.tsx:59–61` now renders:

1. `<Hero onGetStarted={openSignup} />`
2. `<LaunchAnnouncement />`
3. `<HowItWorks />`

This places the announcement in its own dedicated section immediately after the Hero and before How It Works, as suggested.

**Presentation and behavior:**

- `src/home/components/LaunchAnnouncement.tsx` renders a semantic `<section id="waitlist-launch" aria-labelledby="waitlist-launch-heading">` inside the existing `site-content` container.
- Visually it is a dark rounded card (`bg-[#171717]`) with warm orange radial accents consistent with the existing homepage CTA design.
- Content hierarchy:
  - Kicker: `Waitlist Launch 2027`
  - H2: `Doot launches January 1, 2027.`
  - Supporting copy: `Join the waitlist ahead of launch. Eligible waitlist registrations receive a 5% platform fee during the promotion period.`
  - Three structured fact cards:
    - **Launch:** `January 1, 2027, 00:00:00.000 IST`
    - **Eligible waitlist promotion:** `5% platform fee` and `January 1 through March 31, 2027, inclusive IST`
    - **Registration cutoff:** `December 31, 2026, 23:59:59.999 IST` with `Inclusive`
  - Eligibility disclaimer: `Joining the waitlist does not guarantee the promotion. Eligibility is determined by Doot and requires registration by the cutoff.`
  - CTA link: `Join the Waitlist` to `/waitlist`.
- The component is static/display-only; it performs no fetch and has no client-side eligibility logic. Backend eligibility remains authoritative on the existing Waitlist flow.
- No new registration form was created; the existing `/waitlist` page and form remain the registration entry point.

**Runtime verification:** `GET http://localhost:3000/` returned HTTP 200 and server-rendered HTML contained `Waitlist Launch 2027`, `Doot launches January 1, 2027`, the 5% promotion, promotion period, cutoff, disclaimer, and the `Join the Waitlist` CTA between Hero and How It Works. No registration POST was submitted.

## 3. Exact CTA Destination

- Link label: **`Join the Waitlist`**
- Destination: **`/waitlist`**
- Implementation: Next.js `<Link href={WAITLIST_PATH}>` in `LaunchAnnouncement.tsx`, where `WAITLIST_PATH = "/waitlist"` from `src/waitlist/paths.ts:1`.
- Verified by unit test (`href="/waitlist"`, exact label) and by parsing the live homepage HTML: rendered CTA anchor has `href="/waitlist"` and label `Join the Waitlist`.

## 4. Responsive Verification

**Source-level responsive behavior implemented:**

- Outer card uses mobile-first padding and rounded corners: `px-5 py-7 ... sm:px-8 sm:py-9 md:px-10 md:py-10 lg:px-12 lg:py-11`.
- Text block centers on mobile and becomes left-aligned from `md` up: `text-center md:text-left`.
- Fact cards use a single column on mobile and three columns at `sm` and above: `grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4`.
- Bottom action row stacks vertically on mobile and becomes a horizontal space-between row from `sm` up.
- CTA is full width on mobile for touch usability and auto-width from `sm` up: `w-full ... sm:w-auto`.
- Decorative glows are `pointer-events-none` and `aria-hidden="true"`; no horizontal overflow is introduced.

**Runtime/build evidence:**

- Live `GET /` returned HTTP 200 with the announcement section embedded in the server-rendered homepage.
- Production `next build` succeeded and prerendered `/` statically.

**Browser tooling availability:** The repository has no Playwright/other browser automation dependency installed, and the in-app browser session had no attached tab/viewport-resize operation available. Therefore automated desktop/mobile screenshot comparison at multiple viewport widths was **not** performed; responsive verification is source-level plus server-rendered HTML/build inspection. No existing browser test setup was bypassed or added.

## 5. CSP Development Fix and Production Security Verification

### Root cause addressed

- Local `.env.local` configures `NEXT_PUBLIC_API_BASE_URL` as `http://localhost:5001/api/v1`.
- The previous CSP had `connect-src 'self' https:`, which blocks a browser fetch from `http://localhost:3000` to `http://localhost:5001`.
- `next.config.ts` now derives at most **one** development-only connect origin from the configured `NEXT_PUBLIC_API_BASE_URL`.

### Minimal scoped behavior

`resolveDevelopmentApiConnectOrigin(apiBaseUrl)`:

1. Trims/parses the configured URL using `URL`.
2. Returns `null` if missing, malformed, not `http:`, or if the hostname is not a local loopback hostname (`localhost`, `127.0.0.1`, `[::1]`, `::1`).
3. Otherwise returns only `parsed.origin` (scheme + host + port, no path/query).

`buildContentSecurityPolicy({ isProduction, apiBaseUrl })`:

- Starts `connect-src` with `'self' https:`.
- Adds the resolved loopback HTTP origin **only when `isProduction` is false**.
- When `isProduction` is true, no HTTP origin is added, even if a local HTTP API URL is present in the environment.
- All other CSP directives remain unchanged (`default-src`, `base-uri`, `object-src`, `frame-ancestors`, `form-action`, `script-src`, `style-src`, `img-src`, `font-src`, `frame-src`, `worker-src`).

### Verified behavior

- **Development config test:** `buildContentSecurityPolicy({ isProduction: false, apiBaseUrl: "http://localhost:5001/api/v1" })` produces `connect-src 'self' https: http://localhost:5001;` and retains the existing dev-only `'unsafe-eval'` script behavior.
- **Live running dev response:** After the change, both `GET /` and `GET /waitlist` returned CSP containing:
  `connect-src 'self' https: http://localhost:5001;`
  with all other directives unchanged.
- **Loopback variants tested:** `http://127.0.0.1:5001/api/v1` → `http://127.0.0.1:5001`; `http://[::1]:5001/api/v1` → `http://[::1]:5001`.
- **Rejected origins tested:** `http://example.com:5001/api/v1`, `http://192.168.1.10:5001/api/v1`, `https://localhost:5001/api/v1`, malformed text, whitespace, and undefined do not add a development connect origin.
- **Production test:** With `isProduction: true` and `apiBaseUrl: "http://localhost:5001/api/v1"`, CSP remains `connect-src 'self' https:`, contains no `http://localhost:5001`, and omits `'unsafe-eval'`.
- **Production build:** `npm run build` ran with `NODE_ENV=production` and succeeded.
- No backend CORS/config change was needed.

## 6. Tests Executed and Results

| Check                                                                                                                                                                                                  | Result                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| `npm run typecheck` (`tsc --noEmit`)                                                                                                                                                                   | **PASS** — exit 0                                                                                      |
| `npm run lint` (`eslint`)                                                                                                                                                                              | **PASS** — exit 0                                                                                      |
| `npx prettier --check next.config.ts src/home/components/Home.tsx src/home/components/LaunchAnnouncement.tsx src/home/components/LaunchAnnouncement.test.ts src/lib/security/security-headers.test.ts` | **PASS** — all matched files formatted                                                                 |
| Focused Vitest run for new/affected Waitlist, announcement, and CSP tests                                                                                                                              | **PASS** — 9 files, 59 tests passed                                                                    |
| Full `npm test` (`vitest run`)                                                                                                                                                                         | **PASS** — 43 test files, 208 tests passed                                                             |
| `npm run build` (`NODE_ENV=production next build`)                                                                                                                                                     | **PASS** — exit 0; compiled and generated 18 static pages, routes include `/` and `/waitlist`          |
| Runtime `GET http://localhost:3000/`                                                                                                                                                                   | **PASS** — HTTP 200; announcement rendered; CTA anchor `href="/waitlist"`, label `Join the Waitlist`   |
| Runtime `GET http://localhost:3000/waitlist`                                                                                                                                                           | **PASS** — HTTP 200; existing route still renders; CSP includes local API origin                       |
| Live CSP header check                                                                                                                                                                                  | **PASS** — dev header includes `connect-src 'self' https: http://localhost:5001;`                      |
| Responsive desktop/mobile screenshot test                                                                                                                                                              | **Not performed** — no Playwright/automation dependency or attached browser viewport tooling available |
| Real Waitlist registration / DB / email                                                                                                                                                                | **Not performed** (prohibited); no claim of successful registration is made                            |

## 7. Existing Changes Preserved

- `src/app/globals.css` SHA-256 before and after: `96d8ff03109024a418dde5245101c66491eed432a4a740b6b5fde453f120d7ba`; existing uncommitted reduced-motion CSS change remains untouched.
- `.env.local`, `.env.local.example`, and `.env.production.example` were not modified; environment file mtimes were unchanged.
- No Git branch switch, staging, commit, push, merge, rebase, reset, clean, stash, or worktree action was performed. All pre-existing staged/index state was left untouched.
- Existing `/waitlist` page, Waitlist registration form, Waitlist API integration, and all backend files were preserved.
- No actual Waitlist registration, database migration/access, email/campaign, provider action, or deployment was performed.

## 8. Remaining Blockers

- **None blocking the homepage announcement or the scoped local-development CSP fix.**
- **Not performed / out of scope:** production deployment, live end-to-end registration verification against a database/email provider, and multi-viewport visual screenshot QA. Registration was intentionally not submitted; no successful registration is claimed.
- **Production deployment caveat:** the production build must be deployed with the updated `next.config.ts`, and its deployed `NEXT_PUBLIC_API_BASE_URL` should use HTTPS for CSP compatibility and the intended backend origin. Production CSP remains `connect-src 'self' https:` with no HTTP loopback exception.
- The existing uncommitted `src/app/globals.css` modification remains in the workspace for the owner as required.
