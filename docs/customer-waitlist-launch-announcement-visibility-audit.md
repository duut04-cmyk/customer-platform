# Customer Platform — Waitlist Launch Announcement Visibility Audit

Audit date: 2026-12-18  
Repositories inspected:

- Customer Platform: `/home/codedrill/dutt/customer-platform`
- Backend: `/home/codedrill/dutt/backend`

Scope: strictly read-only source, configuration, and safe local runtime inspection. No source/configuration was modified, no environment file was edited, no Git branch/index/worktree was changed, no database or migration was accessed, no registration was submitted, and no email/campaign was sent. The only file created is this report.

## 1. Executive Verdict

**`PARTIALLY IMPLEMENTED`**

The Waitlist Launch 2027 announcement exists as **static dedicated-page content on `/waitlist`**, and the currently running local Customer Platform dev server serves and renders it. It includes a launch heading, the January 1, 2027 launch date/time, early-access messaging, a 5% promotion explanation, the registration cutoff, responsive layout classes, and a registration CTA/form.

However, **there is no homepage launch announcement** — no banner, modal, promotional section, or homepage component that surfaces the launch event. The homepage body only has navigation/footer links labeled "Waitlist"; its own "Get started" CTAs open the signup auth modal, not `/waitlist`. There is also **no launch countdown component** and no public backend announcement-content endpoint. The backend's "launch announcement campaigns" are admin-only outbound email campaigns, not homepage UI content.

Separately, the dedicated `/waitlist` registration form has a **local-development CSP blocker**: the browser CSP allows `connect-src 'self' https:`, while local `.env.local` configures the API as plain `http://localhost:5001/api/v1`. That blocks browser registration requests in the running local dev setup, but it does **not** prevent the launch content from rendering.

## 2. Relevant Files, Routes, and Line References

### Public routes/pages

| Path                                          | Purpose                                                                                 | Key references    |
| --------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------- |
| `src/app/(public)/page.tsx`                   | Homepage route; renders `@/home`                                                        | Lines 1–5         |
| `src/home/index.tsx`                          | Suspense wrapper around `HomePage`                                                      | Lines 4–10        |
| `src/home/components/Home.tsx`                | Homepage composition: Header, Hero, HowItWorks, AudienceSection, CTA, Footer, AuthModal | Lines 55–72       |
| `src/app/(public)/waitlist/page.tsx`          | Dedicated public `/waitlist` route and launch-aware metadata                            | Lines 7–32        |
| `src/app/(public)/get-started/page.tsx`       | Redirects to `/?auth=login` or `/?auth=signup`; does not show launch content            | Lines 8–16        |
| `src/app/(public)/help/page.tsx`              | Help page shell; no launch announcement                                                 | Lines 12–19       |
| `src/app/(public)/safety-compliance/page.tsx` | Safety page shell; no launch announcement                                               | Lines 12–19       |
| `src/app/layout.tsx`                          | Root layout; imports `globals.css`, generic Doot metadata                               | Lines 1–39        |
| `next.config.ts`                              | Global CSP/security headers                                                             | Lines 5–24, 26–53 |

### Waitlist module and launch content

| Path                                                   | Purpose                                                                                            | Key references                 |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------- | ------------------------------ |
| `src/waitlist/paths.ts`                                | Exports `WAITLIST_PATH = "/waitlist"`                                                              | Line 1                         |
| `src/waitlist/index.tsx`                               | Complete `/waitlist` launch page; launch hero, date card, promotion card, form, next steps, cutoff | Lines 4–22, 24–145             |
| `src/waitlist/waitlistCopy.ts`                         | Static approved launch/promotion/cutoff/fee/GST copy constants                                     | Lines 9–31                     |
| `src/waitlist/components/WaitlistRegistrationForm.tsx` | Client registration form, validation, submission, outcomes, error/rate-limit handling              | Lines 66–157, 170–259, 275–409 |
| `src/waitlist/waitlistForm.ts`                         | Client-side name/email normalize/validate helpers                                                  | Lines 1–49                     |
| `src/waitlist/waitlistRetry.ts`                        | Rate-limit `Retry-After` countdown fallback (not a launch countdown)                               | Lines 1–28                     |
| `src/api/waitlist/waitlist.api.ts`                     | Public POST to backend and strict response validation                                              | Lines 11–105                   |
| `src/api/waitlist/waitlist.constants.ts`               | Endpoint `/waitlist` and source `WAITLIST_PAGE`                                                    | Lines 1–5                      |
| `src/api/waitlist/waitlist.types.ts`                   | Request/response types                                                                             | Lines 1–20                     |
| `src/api/waitlist/index.ts`                            | Public exports                                                                                     | Lines 1–8                      |
| `src/app/globals.css`                                  | Shared design tokens/responsive `.site-content` utility                                            | Lines 4–31, 107–125            |

### Navigation links to `/waitlist`

| Path                               | Behavior                                                                              | Key references                    |
| ---------------------------------- | ------------------------------------------------------------------------------------- | --------------------------------- |
| `src/header/components/Header.tsx` | Adds `{ label: "Waitlist", href: WAITLIST_PATH }`; rendered in desktop and mobile nav | Lines 12, 15–20, 139–148, 257–270 |
| `src/footer/components/Footer.tsx` | Product footer link "Waitlist" to `WAITLIST_PATH`                                     | Lines 6, 67–70                    |

### Backend Waitlist integration

| Path                                                       | Purpose                                                                                          | Key references         |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ---------------------- |
| `src/routes/index.ts`                                      | Mounts public `/waitlist` and admin `/admin/waitlist` routers under `/api/v1`                    | Lines 29–31, 53–54     |
| `src/modules/waitlist/waitlist.routes.ts`                  | Public router; only `POST /` with IP rate limit, schema validation, email rate limit, controller | Lines 11–31            |
| `src/modules/waitlist/waitlist.schema.ts`                  | Public registration payload validation (`name`, `email`, optional `source`)                      | Lines 20–29            |
| `src/modules/waitlist/waitlist.controller.ts`              | Returns 201 for `REGISTERED`, 200 for `ALREADY_REGISTERED`                                       | Lines 8–18             |
| `src/modules/waitlist/waitlist.service.ts`                 | Cutoff check, eligibility calculation, repository registration, confirmation-email queue status  | Lines 19–106           |
| `src/modules/waitlist/waitlist.registration.repository.ts` | Prisma persistence; registration row plus `PENDING` confirmation-email fields                    | Lines 114–140          |
| `src/modules/waitlist/waitlist.constants.ts`               | Backend policy constants and `WAITLIST_CAMPAIGN_ANNOUNCEMENT = "LAUNCH_AND_NEW_YEAR"`            | Lines 7–28             |
| `src/modules/waitlist/waitlist.policy.ts`                  | Campaign audience eligibility policy ("launch announcement campaigns")                           | Lines 35–64            |
| `src/modules/waitlist/waitlist.admin.routes.ts`            | Admin-only (`authenticate`, `requireRole("ADMIN")`) registration/campaign management routes      | Lines 22–88            |
| `src/modules/waitlist/waitlist.campaign.repository.ts`     | Persists launch campaign with `announcement: WAITLIST_CAMPAIGN_ANNOUNCEMENT`                     | Lines 252–279          |
| `src/modules/waitlist/waitlist.campaign.service.ts`        | Campaign list/create/detail/start; blocks start before 2027-01-01 00:00:00 IST                   | Lines 200–265, 268–299 |
| `src/modules/waitlist/waitlist.campaign.worker.ts`         | Background email worker for launch campaign announcements                                        | Lines 119–130, 359–372 |
| `src/config/cors.config.ts`                                | CORS allowlist; local dev defaults include `http://localhost:3000`                               | Lines 3–7, 49–70       |
| `src/app.ts`                                               | CORS middleware exposes `Retry-After`; mounts `/api/v1`                                          | Lines 53–66, 100       |

## 3. Does a Visible Launch Announcement Exist on the Homepage?

**No. The homepage has no launch announcement.**

Source evidence:

- `src/home/components/Home.tsx:55–64` renders exactly:
  - `<Header ... />`
  - `<main>` containing `<Hero />`, `<HowItWorks />`, `<AudienceSection />`, `<CTA />`
  - `<Footer ... />`
  - `<AuthModal ... />`
- There is no Waitlist/launch/announcement component imported or rendered in `Home.tsx`.
- `src/home/components/Hero.tsx:35–45` uses generic delivery messaging (`Local delivery, simplified`; `Send anything locally. We'll handle the delivery.`).
- `src/home/components/Hero.tsx:69–82` offers "Get started" (opens signup) and "How it works"; it does not mention Waitlist or launch.
- `src/home/components/CTA.tsx:47–64` offers generic "Your next local delivery starts here" and "Get started"; it does not mention Waitlist or launch.
- A repository/source search for `announcement`, `countdown`, `launch event`, `banner`, `campaign`, `promote`, `2027`, `January`, `early access` found launch content only in the Waitlist module/metadata, plus one unrelated auth resend-cooldown comment and dev-design-system comment.
- The only homepage occurrence of "Waitlist" is the navigation/footer link (`Header.tsx:17`, `Footer.tsx:68–70`).

Runtime evidence from the already-running local dev server (cwd `/home/codedrill/dutt/customer-platform`, port 3000):

- `GET /` returned HTTP 200 and server-rendered body text did **not** contain "January 1, 2027", launch-event copy, announcement copy, promotion copy, or a Waitlist form. It contained only the "Waitlist" navigation/footer link among Waitlist terms.
- `GET /help` returned HTTP 200 with no launch announcement.
- `/get-started` redirects to the auth flow rather than showing launch content.

Therefore the homepage absence is **not** a hidden-rendering bug, feature-flag suppression, or failed API request. A homepage announcement was never built/wired into `Home.tsx`.

## 4. Does the Waitlist Registration Form Exist and Work at Code Level?

**Yes at source/component level; full browser-to-database registration was not exercised in this read-only audit, and local browser submission is currently blocked by CSP.**

What exists:

- The public route is `src/app/(public)/waitlist/page.tsx:25–32`; it wraps `<WaitlistPageContent />` in `<PublicPageShell>` with no auth guard.
- `src/waitlist/index.tsx:96–142` renders `#register` and `<WaitlistRegistrationForm />` at line 101.
- `src/waitlist/components/WaitlistRegistrationForm.tsx:275–409` renders labels/inputs for full name and email, client-side validation, submit button, loading state, error alerts, and privacy note.
- `WaitlistRegistrationForm.tsx:94–157` normalizes input, validates, calls `registerWaitlist({ name, email, source: "WAITLIST_PAGE" })`, and maps outcomes:
  - `REGISTERED` → "You're on the waitlist!" success state (`170–206`)
  - `ALREADY_REGISTERED` → duplicate state (`208–223`)
  - `410` / `WAITLIST_REGISTRATION_CLOSED` → closed state (`128–133`, `225–242`)
  - `429` / `RATE_LIMIT_EXCEEDED` → bounded retry cooldown (`134–138`, `261–270`)
  - `status === 0` / network failure → "We couldn't reach Doot..." (`139–140`)
  - `400` / `5xx` / other → generic error messages (`141–152`)
- `src/api/waitlist/waitlist.api.ts:92–105` posts `WAITLIST_ENDPOINTS.register` (`"/waitlist"`) with `auth: false` and `credentials: "omit"`, then strictly validates the backend response contract with `parseWaitlistRegistrationResponse` (`50–90`).
- `src/api/client.ts:305–318` sends the browser `fetch(buildUrl(path), ...)` request; network/CSP failures are classified as `status: 0`, `NETWORK_ERROR` (`248–271`).

Backend availability at code/runtime level:

- `backend/src/routes/index.ts:53` mounts the public waitlist router at `/api/v1/waitlist`.
- `backend/src/modules/waitlist/waitlist.routes.ts:22–28` defines **only** `POST /`, with IP rate limit, body validation, email rate limit, and controller. There is no auth middleware or public `GET` announcement route.
- Payload validation accepts `name` (2–100), lowercased `email`, optional `source` (`backend/src/modules/waitlist/waitlist.schema.ts:20–29`).
- `backend/src/modules/waitlist/waitlist.service.ts:41–106` rejects after cutoff with `410`/`WAITLIST_REGISTRATION_CLOSED`, computes eligibility, creates/duplicates registration, and returns the response schema the frontend expects.
- `backend/src/modules/waitlist/waitlist.registration.repository.ts:114–140` persists to Prisma `waitlistRegistration` and marks confirmation email `PENDING`; actual registration therefore requires the database and background confirmation-email worker.
- Safe runtime probes: backend process cwd was `/home/codedrill/dutt/backend`; `GET http://localhost:5001/health` and `/api/v1/health` returned 200; `GET http://localhost:5001/api/v1/waitlist` returned 404, consistent with a POST-only route. No POST was sent, so no registration, DB write, or email was attempted.

Existing test coverage (not re-run in this read-only audit):

- `src/app/(public)/waitlist/page.test.ts:78–153` verifies metadata and `/waitlist` renders heading, launch date, promotion, cutoff, form, header/footer without auth redirect.
- `src/waitlist/components/WaitlistRegistrationForm.test.ts` covers form interactions, outcomes, errors, and Retry-After cooldown.
- `src/waitlist/waitlistCopy.test.ts`, `waitlistForm.test.ts`, `waitlistRetry.test.ts` cover copy/validation/retry helpers.
- `src/api/waitlist/waitlist.api.test.ts` and `waitlist.response.test.ts` cover strict response contract, no auth/cookies, duplicate response, and malformed HTTP responses.
- Existing Phase 1 integration validation recorded Customer typecheck/lint/build exit 0 and 42 test files / 197 tests passed. No tests or builds were re-run here.

## 5. Launch Content Audit

| Requirement                                   | Present?                                                   | Evidence / notes                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Launch event announcement/promotional heading | Yes, on `/waitlist` only                                   | `src/waitlist/index.tsx:30–40`: kicker "Early waitlist registration", H1 "Be ready for the Doot launch.", copy "Doot is launching on January 1, 2027 (...)"                                                                                                                                                                                                                                                                                               |
| Explicit launch date/time                     | Yes, static copy                                           | `src/waitlist/index.tsx:53–64`: "Application launch date", `January 1, 2027`, `January 1, 2027, 00:00:00.000 IST`; date source is hardcoded in `src/waitlist/waitlistCopy.ts:9–17`, not fetched from backend                                                                                                                                                                                                                                              |
| Launch countdown                              | **No**                                                     | No countdown component/timer for launch. The only "countdown" behavior is the 429 `Retry-After` cooldown in `WaitlistRegistrationForm.tsx:78–90, 261–270` and `waitlistRetry.ts:1–28`                                                                                                                                                                                                                                                                     |
| Waitlist registration CTA                     | Yes, on `/waitlist` and nav/footer                         | `WaitlistRegistrationForm.tsx:280–294, 395–403` ("Join the waitlist"); Header/Footer links to `/waitlist`. Homepage hero/CTA do not link to `/waitlist`                                                                                                                                                                                                                                                                                                   |
| Launch benefits / early-access messaging      | Partially/yes on `/waitlist`                               | `src/waitlist/index.tsx:30–49, 66–92`: early waitlist registration, launch updates, 5% platform fee for eligible waitlist members during Jan 1–Mar 31, 2027, eligibility disclaimer; `WaitlistRegistrationForm.tsx:282, 290–292` "Early access" and "register for launch updates"                                                                                                                                                                         |
| Registration cutoff messaging                 | Yes                                                        | `src/waitlist/index.tsx:130–139`; success/closed states in `WaitlistRegistrationForm.tsx:195–204, 232–239`                                                                                                                                                                                                                                                                                                                                                |
| Responsive desktop/mobile presentation        | Source-level yes; visual multi-viewport test not performed | `/waitlist` uses mobile-first classes, e.g. `src/waitlist/index.tsx:27–29` single column then `lg:grid-cols-[...]`, centered then `lg:text-left`, responsive padding `sm:... md:... lg:...`, outer `overflow-x-hidden`; form card `p-5 sm:p-7 md:p-8` (`WaitlistRegistrationForm.tsx:278`), full-width mobile buttons (`250`, `397`). No bespoke announcement-specific CSS file exists; styles are Tailwind utilities plus shared tokens in `globals.css` |
| Homepage announcement                         | **No**                                                     | Homepage body contains only Hero/HowItWorks/AudienceSection/CTA (`Home.tsx:58–63`); no launch copy/date/CTA                                                                                                                                                                                                                                                                                                                                               |

Existing metadata on `/waitlist` (`src/app/(public)/waitlist/page.tsx:7–23`) includes title "Join the Waitlist | Doot" and Open Graph/Twitter titles "Join the Doot waitlist — Launching January 1, 2027". That metadata is route-specific and does not surface on the homepage.

## 6. Feature Flags and Conditions

- **No Waitlist or announcement feature flag exists** in Customer Platform source. `NEXT_PUBLIC_*` references are limited to Google Maps, Google client ID, Cashfree flags, delivery poll interval, API base URL, and dev mock/simulate flags. There is no `NEXT_PUBLIC_WAITLIST_*`, announcement, countdown, or launch flag.
- The `/waitlist` page is unconditionally rendered; it has no auth guard or `isAuthenticated` conditional. `PublicPageShell` (`src/common/components/PublicPageShell.tsx:23–68`) includes Header/Footer/AuthModal only.
- The `Suspense fallback={null}` wrapper in `src/app/(public)/waitlist/page.tsx:27` is a transient Suspense fallback, not a hide condition; runtime HTML contains the full page.
- Launch content uses static display constants (`waitlistCopy.ts:9–31`) and does not check current time on the frontend to hide the announcement. Registration cutoff enforcement is backend-authoritative (`backend/.../waitlist.service.ts:49–56`), with `410` mapped to a closed state in the form.
- Existing homepage CTAs `Get started` invoke `openSignup`/AuthModal (`Home.tsx:23–44, 55–70`), not `/waitlist`. This is why visitors on `/` do not encounter the Waitlist experience unless they click the small Header/Footer "Waitlist" link.
- No `middleware.ts`/proxy route guard was found under `src`.

## 7. API / CSP / Configuration Blockers

### A. Local development CSP blocks browser registration calls (confirmed by config + runtime headers)

- CSP is defined in `next.config.ts:5–24` and applied to all routes at `46–53`.
- Directive at `next.config.ts:21`: `connect-src 'self' https:`.
- Local Customer Platform `.env.local` configures `NEXT_PUBLIC_API_BASE_URL` as `http://localhost:5001/api/v1` (scheme `http`, host `localhost`, port `5001`, path `/api/v1`). No secret values are shown here.
- `src/config/env.ts:7–21` requires and trims `NEXT_PUBLIC_API_BASE_URL`; the browser `apiClient` builds requests from it (`src/api/client.ts:54–57, 305–313`).
- The running frontend on `http://localhost:3000` sent CSP header `connect-src 'self' https:` (observed via `GET /` and `GET /waitlist`). `'self'` is only the frontend origin (`http://localhost:3000`), and `http://localhost:5001` is neither `'self'` nor `https:`. Therefore a browser `fetch("http://localhost:5001/api/v1/waitlist", ...)` is disallowed by CSP before reaching the backend.
- When CSP blocks fetch, `fetch` throws; `client.ts:248–271, 305–318` classifies that as `status: 0`, and the form shows "We couldn't reach Doot. Check your connection and try again." (`WaitlistRegistrationForm.tsx:139–140`). This does not affect rendering of the static `/waitlist` announcement content.
- Production example `.env.production.example` uses an `https://...` API base, which would match `https:` in CSP. Actual deployed environment/build is not verified here. Fixing local dev CSP should not weaken production CSP; see remediation.

### B. Backend CORS

- Backend CORS uses an explicit allowlist (`backend/src/config/cors.config.ts:31–70`); in development with unset explicit frontend URLs, defaults include `http://localhost:3000` and `http://127.0.0.1:3000` (`3–7, 56–58`).
- `backend/src/app.ts:54–66` configures CORS with `credentials: true` and exposes `Retry-After`.
- No source-level CORS defect was identified for `localhost:3000`. In the local HTTP setup, CSP blocks before CORS is relevant. Any deployed origin still must match backend `FRONTEND_URL`/allowlist configuration.

### C. API base URL configuration

- Missing `NEXT_PUBLIC_API_BASE_URL` would cause a request-time error (`src/config/env.ts:12–17`). It is present in local `.env.local`.
- Next.js inlines `NEXT_PUBLIC_*` at build time (documented in `.env.production.example:1–9`); a deployed build must have been built with the correct HTTPS API URL for registration calls to be allowed by CSP and to reach the intended backend.

### D. Backend launch announcement/campaign distinction

- Backend public Waitlist router provides **registration only** (`POST /api/v1/waitlist`); there is no public endpoint returning homepage announcement content.
- Backend has launch-announcement **email campaign management**, but it is admin-only (`backend/src/modules/waitlist/waitlist.admin.routes.ts:32, 42–73`): create/list/detail/start/retry campaigns under `/api/v1/admin/waitlist/campaigns`.
- Campaign records use `announcement: WAITLIST_CAMPAIGN_ANNOUNCEMENT` (`"LAUNCH_AND_NEW_YEAR"`) (`backend/src/modules/waitlist/waitlist.constants.ts:27–28`; `waitlist.campaign.repository.ts:257–268`).
- Starting a campaign is blocked before January 1, 2027 at 00:00:00 IST (`backend/src/modules/waitlist/waitlist.campaign.service.ts:200–220, 258–265`).
- Campaign delivery is asynchronous email through `sendWaitlistCampaignEmail` (`backend/src/modules/waitlist/waitlist.campaign.worker.ts:119–130, 359–372`).
- This campaign feature does **not** create or feed a frontend announcement/banner. It is a separate outbound-email capability.

### E. Database/worker

Registration requires Prisma database writes plus queued confirmation-email handling (`waitlist.registration.repository.ts:114–140`); full end-to-end registration could not be verified read-only and is outside this audit's non-mutating scope.

## 8. Precise Root Cause and Remaining Uncertainty

### Root cause of the missing homepage announcement

**The homepage announcement was never built or wired into the homepage.** `Home.tsx` composes only Hero, HowItWorks, AudienceSection, and CTA between Header and Footer. None of those components contains launch/announcement copy or a `/waitlist` CTA. The launch event content exists only as the dedicated `/waitlist` page (`src/waitlist/index.tsx`), discoverable through Header/Footer "Waitlist" links or direct URL. There is no feature flag hiding a homepage component, no failed announcement API call, and no runtime rendering failure — the homepage source and served HTML simply contain no announcement.

### Additional gaps

1. **No launch countdown** exists; only static date/time copy and an unrelated rate-limit retry countdown.
2. **No dynamic/public announcement content contract** exists; launch copy is hardcoded in `waitlistCopy.ts`, while backend "announcement campaigns" are admin email campaigns.
3. **Local dev browser registration is blocked by CSP** because HTTP `localhost:5001` is not allowed by `connect-src 'self' https:`.

### Remaining uncertainty

- No real browser form submission was performed (would attempt registration/write/email, prohibited). The CSP conclusion is based on the actual served CSP header, local API base configuration, and browser fetch code, not an attempted submission.
- Visual desktop/mobile rendering was not screenshot-tested at multiple viewports in this audit; responsive Tailwind classes are present in source and SSR HTML rendered successfully.
- Production deployment/build environment, actual production CSP/API URL matching, backend deployment state, DB availability, and email delivery were not verified and are outside this read-only audit.

## 9. Prioritized Remediation Plan

### P0 — Decide the intended announcement surface, then surface it on the homepage

If the requirement is a visible launch announcement on the homepage:

1. Add a reusable launch announcement component, e.g. `src/home/components/LaunchAnnouncement.tsx` (or `src/waitlist/components/LaunchAnnouncement.tsx` if reused on both `/` and `/waitlist`).
   - Content: launch heading, `January 1, 2027` date/time, early-access/promotion messaging, eligibility disclaimer, and prominent CTA `<Link href={WAITLIST_PATH}>` to `/waitlist`.
   - Reuse `WAITLIST_DISPLAY_COPY` and `WAITLIST_PATH` instead of duplicating date/fee text.
   - Render server-visible content (no client-only fetch/flag required) and responsive Tailwind classes consistent with the existing design system; accessible semantics/contrast/focus styles.
2. Render it in `src/home/components/Home.tsx` (for example between `<Header>` and `<Hero>`, or between `<Hero>` and `<CTA>` per design intent), ensuring it is not gated by auth/search params.
3. Add an explicit homepage CTA to `/waitlist`; the existing "Get started" CTAs open signup, so visitors currently have no launch callout in the homepage body.

### P1 — Fix local development CSP for Waitlist/API registration without weakening production

Proposed files:

- `next.config.ts`
- `src/lib/security/security-headers.test.ts`
- Optionally `.env.local.example` documentation; do not modify actual `.env.local` without authorization.

Approach: when `!isProduction`, include the configured local API origin (scheme/host/port) in `connect-src` — or an explicit dev-only origin configuration derived from `NEXT_PUBLIC_API_BASE_URL` — while keeping production `connect-src 'self' https:`. Avoid enabling arbitrary `http:` in production. Verify CSP and CORS together in the running browser/dev setup.

### P2 — Add countdown only if the product requirement explicitly calls for one

Proposed files:

- New `src/waitlist/components/LaunchCountdown.tsx` (client component, hydration-safe, accessible text, reduced-motion-safe, handles before-launch/cutoff/passed states).
- `src/waitlist/waitlistCopy.ts` (add canonical launch instant, e.g. `launchAtIso: "2027-01-01T00:00:00.000+05:30"` or UTC equivalent already aligned with backend).
- Render in `src/home/components/LaunchAnnouncement.tsx` and `src/waitlist/index.tsx`.

If static date display is sufficient, skip this; the existing page already states the launch date and time.

### P2 — Make announcement content admin-controlled only if marketing needs no-deploy updates

The current admin campaign feature cannot feed the homepage. If dynamic announcement content is required:

- Add a new public read-only backend endpoint/contract (separate from admin email campaigns), or a dedicated public announcement configuration.
- Add a frontend API client under `src/api/waitlist/` with static fallback copy so page rendering never depends on a successful API call.
- Add Admin Panel editing only if authorized. Database/model changes require separate owner/database authorization; no migration was proposed or performed here.

### P2 — Single source of truth for launch policy copy

Frontend `waitlistCopy.ts` and backend `waitlist.constants.ts`/`waitlist.copy.ts` duplicate launch dates/fee values. Add a cross-app drift test or generated/shared contract when authorized so homepage and `/waitlist` announcement copy cannot diverge from backend policy.

## 10. Tests Required to Verify the Eventual Fix

1. **Homepage rendering test** (new `src/home/components/Home.test.tsx` or `LaunchAnnouncement.test.tsx`):
   - Renders launch heading, `January 1, 2027`, early-access/promotion messaging, and CTA link with `href="/waitlist"`.
   - Renders without authentication/search params; not behind a flag.
   - Preserves accessible heading structure (does not introduce duplicate H1 unexpectedly).
   - CTA navigates to `/waitlist` (or link target asserted).
2. **Existing `/waitlist` regression** (`src/app/(public)/waitlist/page.test.ts`):
   - Continue asserting launch date, promotion, cutoff, form, and public shell render.
3. **Responsive/browser visibility test** (Playwright or equivalent):
   - At desktop and mobile viewports, homepage announcement is visible, no horizontal overflow, CTA is keyboard-focusable and navigates to `/waitlist`; `/waitlist` launch content and form remain visible.
   - If added, countdown is legible and accessible at both viewports.
4. **CSP tests** (`src/lib/security/security-headers.test.ts` + runtime browser check):
   - Development CSP permits the configured local HTTP API origin.
   - Production CSP remains `'self'`/HTTPS-only and does not include HTTP localhost.
   - Browser console shows no CSP violation when registration fetch is attempted against a mocked/test endpoint.
5. **Registration end-to-end/browser boundary test**:
   - In local dev with authorized test backend/mock, POST `/api/v1/waitlist` passes CSP/CORS and renders `201` success, `200` duplicate, `410` closed, `429` retry cooldown, and network/5xx error states.
   - Existing API contract and component tests remain green; no real emails/campaigns sent in automated tests.
6. **Countdown tests if added**:
   - Fake timers for before launch, at cutoff, at launch, and after launch; no hydration mismatch; accessible text; reduced-motion behavior.
7. **Backend contract test if dynamic public announcement endpoint is added**:
   - Public read-only endpoint returns safe announcement content; admin campaign endpoints remain `ADMIN`-protected and separate.
8. **Standard verification after changes**:
   - Customer: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
   - Backend (if touched): typecheck/build/tests for affected waitlist modules; DB integration tests only in an authorized disposable/local test environment.

## 11. Implemented vs Still Needed

### Already implemented and observable now

- Public `/waitlist` route and page shell, linked from desktop/mobile header and footer.
- Static launch announcement content on `/waitlist`: launch heading, January 1, 2027 launch date/time in IST, early-access messaging, 5% promotion messaging, cutoff, eligibility disclaimer, responsive Tailwind layout, and route metadata/OG/Twitter copy.
- Registration form UI and client validation, public API client call to `POST /api/v1/waitlist`, strict response parsing, duplicate/closed/rate-limit/error UX.
- Backend public `POST /api/v1/waitlist` endpoint with schema validation, rate limits, cutoff/eligibility logic, Prisma persistence, and queued confirmation-email state; admin-only launch email campaign management and worker.
- Local running Customer dev server serves `/waitlist` with launch content even though the homepage has no announcement.

### Still needed / not implemented

- **Homepage launch announcement UI and CTA** (root cause of homepage absence): no banner/section/modal/component exists on `/`; only nav/footer links point to `/waitlist`.
- **Launch countdown** (if required): no launch timer exists; only retry cooldown countdown.
- **Local dev CSP connectivity fix**: `connect-src 'self' https:` blocks configured `http://localhost:5001` API calls; registration cannot work from the local browser until fixed or served over allowed HTTPS/same-origin.
- **Dynamic/admin-managed public announcement content** (if desired): not implemented; admin launch campaigns are email-only, not website content.
- **Visual/multi-viewport browser verification** of the announcement and responsive presentation.
- **Production/live verification**: actual deployed build API URL/CSP alignment, database/migration readiness, and live registration remain unverified and were not touched in this audit.
