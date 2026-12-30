# Customer Platform — Phase 4D Premium Waitlist Registration Page Report

Date: 2026-12-23  
Repository: `/home/codedrill/dutt/customer-platform`  
Branch (unchanged): `waitlist-integration-2027`  
HEAD (unchanged): `96b3d962dabc48a4e4a77fef03aa14ffd439930b`

## Final Verdict

**`PREMIUM WAITLIST REDESIGN COMPLETE — REGISTRATION FLOW PRESERVED`**

The `/waitlist` route now uses the Phase 4C visual language: warm cream atmosphere, orange/charcoal launch panel, shared countdown, motion classes, and a premium registration card. The existing registration request, normalization, validation, response parsing, duplicate handling, rate-limit handling, and closed/error semantics were preserved. Browser state checks and the homepage-to-waitlist journey used request interception mocks; no real waitlist registration, email, database, or backend mutation was performed.

## 1. Previous Visual Issues

The old waitlist page:

- Read as a generic white marketing page with a separate gray form section below the fold.
- Did not reuse the shared launch-state countdown; it had static launch-date cards instead of a live countdown.
- Had no motion language matching the redesigned homepage.
- Used several small informational cards plus a long next-steps card and a separate cutoff card, making the page longer and less visually focused.
- Used the default public header/footer guest actions on `/waitlist` even before launch, unlike the Phase 4C homepage where Login/Get started are hidden pre-launch.
- Presented success, duplicate, and closed states as plain text blocks without a strong confirmation visual.
- Used standard 40px inputs and a small default form card rather than a premium conversion card.

## 2. New Page Composition

The new `/waitlist` experience is cohesive with Phase 4C:

```text
Shared Header (Doot branding, nav, prelaunch guest-action gating, mobile drawer)
Main .site-content top section
├── Warm cream ambient background: orange radial glows, dotted grid, route accent
├── Two-column desktop layout (lg+); stacked mobile layout
│   ├── Left column (launch message + promotion)
│   │   ├── WaitlistHero
│   │   │   ├── EARLY WAITLIST REGISTRATION badge
│   │   │   ├── "Be among the first to experience Doot."
│   │   │   ├── Supporting launch message
│   │   │   └── "Reserve your place" anchor → #register
│   │   └── WaitlistPromotionPanel
│   │       ├── A LAUNCH EXCLUSIVE / WAITLIST OPEN badges
│   │       ├── "5% platform fee on eligible bookings"
│   │       ├── Promotion clarification (not discount on entire booking amount)
│   │       ├── Shared 4-unit LaunchCountdown + Launching January 1, 2027
│   │       ├── Promotion period + Registration cutoff
│   │       └── Eligibility / regular fee / GST disclaimer
│   └── Right column (#register)
│       ├── WaitlistRegistrationForm
│       │   ├── "Registration" / "Reserve your place." / "Join the Doot launch waitlist."
│       │   ├── Full name + Email address (48px inputs, visible focus/error states)
│       │   ├── "Join the Waitlist" CTA with spinner / rate-limit / retry labels
│       │   └── No-payment reassurance
│       └── WaitlistNextSteps ("What happens next", 3 compact steps)
Shared Footer (prelaunch account actions hidden; postlaunch restored)
```

- On desktop (`lg+`), the launch experience is left and the form is immediately visible on the right.
- On mobile, hero copy and the "Reserve your place" CTA appear first, then the compact dark launch panel, then the registration card and next steps. The form is not preceded by unrelated marketing sections.
- The existing header/footer components are reused; no second navigation was introduced.

## 3. Files Changed

| File                                                        | Change                                                                                                                                                                                 |
| ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/common/components/PublicPageShell.tsx`                 | Added optional `showGuestActions` / `showAccountActions` props (default `true`) so launch-gated public routes can hide pre-launch guest actions without changing Help/Safety behavior. |
| `src/app/(public)/waitlist/page.tsx`                        | Removed hard-coded `PublicPageShell` wrapper; page still exports the same metadata and renders `WaitlistPageContent` in Suspense.                                                      |
| `src/waitlist/index.tsx`                                    | Now client composition using `PublicPageShell` + shared `useHomepageLaunchState`, new ambient background/hero/promo/form/next-steps layout, and launch-gated guest actions.            |
| `src/waitlist/components/WaitlistHero.tsx`                  | New launch hero with orange highlight, supporting copy, and `#register` anchor CTA.                                                                                                    |
| `src/waitlist/components/WaitlistPromotionPanel.tsx`        | New dark charcoal/orange promotion panel reusing `LaunchCountdown` and `WAITLIST_DISPLAY_COPY`.                                                                                        |
| `src/waitlist/components/WaitlistNextSteps.tsx`             | Compact "What happens next" card retaining queued-confirmation wording.                                                                                                                |
| `src/waitlist/components/WaitlistRegistrationForm.tsx`      | Visual redesign of form, loading/error/rate-limit/duplicate/success/closed states; state logic, API calls, validation, normalization, retry timing, and response handling preserved.   |
| `src/app/(public)/waitlist/page.test.ts`                    | Updated/added tests for new layout, countdown, date/promo/eligibility copy, pre/post-launch header/footer state, mobile navigation, motion classes, and form presence.                 |
| `src/waitlist/components/WaitlistRegistrationForm.test.ts`  | Updated heading/CTA expectations and added initial reassurance/CTA test while retaining all API/error/duplicate/rate-limit/closed/loading/double-submit tests.                         |
| `docs/customer-waitlist-premium-redesign-phase4d-report.md` | This report.                                                                                                                                                                           |

No Phase 4D change was required to `src/app/globals.css`; the waitlist page reuses the Phase 4C `home-*` motion/reduced-motion rules already present. No API client, backend, database, Prisma, or `.env*` files were changed.

## 4. Motion Design

The waitlist page reuses the exact Phase 4C motion language without new dependencies or decorative JavaScript timers:

- **Hero copy:** `.home-enter` / delayed classes on badge, H1, supporting text, and CTA anchor (`home-rise`).
- **Promotion card + registration card + success state:** `.home-card-enter` fade/scale entrance (`home-card-in`) on card wrappers; success card uses the same class after confirmed registration.
- **Ambient background:** `.home-glow` / `.home-glow-delayed` slow transform drift; `.home-route-path` dashed animated route.
- **Countdown digits:** shared `LaunchCountdown` with `.home-countdown-digit` per-digit transitions only; no card-level per-second animation.
- **CTA interaction:** `.home-cta` hover lift/shadow and pressed scale.
- **Loading spinner:** existing `motion-safe:animate-spin` retained.

### Reduced-motion behavior

All Phase 4C/motion classes have animation definitions only under `@media (prefers-reduced-motion: no-preference)`. Under `prefers-reduced-motion: reduce`, the waitlist page inherits `animation: none`, no CTA transitions/transforms, and base content stays fully visible (`opacity: 1`, `visibility: visible`).

Browser verification with reduced-motion emulation at all 7 priority viewports confirmed:

- Animation name `none` for H1, promo wrapper, form/card, glow, route, countdown digit, and CTA.
- `opacity: 1`, visibility visible, no horizontal overflow, countdown/form content present.
- Reduced-motion screenshots: `/tmp/opencode/phase4d-screens/waitlist-reduced-motion-{1440x900,1366x768,1280x800,390x844,375x812,360x800,320x700}.jpg`.

## 5. Registration Workflow Preservation

Unchanged in `WaitlistRegistrationForm.tsx` and API layer:

- Single endpoint `POST /api/v1/waitlist` via existing `registerWaitlist()` / `WAITLIST_ENDPOINTS.register`.
- Exact request payload `{ name, email, source: "WAITLIST_PAGE" }`.
- `normalizeWaitlistSubmission` trims name and trims/lowercases email.
- `validateWaitlistForm` / error messages unchanged.
- `parseWaitlistRegistrationResponse` contract unchanged.
- `auth: false`, `credentials: "omit"` unchanged.
- REGISTERED/QUEUED success handling unchanged; message says confirmation email **queued for delivery**, never delivered.
- ALREADY_REGISTERED/NOT_QUEUED duplicate handling unchanged; no new confirmation email claim.
- HTTP 410 / `WAITLIST_REGISTRATION_CLOSED` closed state unchanged.
- HTTP 429 rate-limit behavior, `Retry-After` resolution, one-second cooldown countdown, cleanup, and fallback preserved.
- Network/server/400/malformed-response safe messaging preserved.
- In-flight ref/submitting state prevents double submission; inputs preserve values and disable during submit.
- No new fields, no client-side eligibility calculation, no second registration endpoint, no second launch clock.

## 6. Success / Error / Loading States

- **Success (REGISTERED + QUEUED):** emerald check tile, "Registration confirmed" kicker, "You're on the list!", confirmation queued-for-delivery text with submitted email, launch date reminder, eligibility/fee disclaimer, secondary "Register another email" reset. No second form; no promise of eligibility.
- **Duplicate:** orange info tile, "Already registered", "This email is already on the waitlist", explicit "No new confirmation email was queued.", "Use a different email" reset.
- **Closed (HTTP 410):** muted lock tile, "Waitlist registration is closed", cutoff/launch reminder, no retry button.
- **Validation:** red field-level messages with `role="alert"`, `aria-describedby`, `aria-invalid`; no request sent.
- **Loading:** 48px full-width CTA disabled, spinner + `Joining waitlist...`, form `aria-busy="true"`, inputs retain values.
- **Rate limit:** amber-tinted status panel "Too many requests. Please try again in N seconds.", disabled CTA `Try again in Ns`, re-enables when countdown reaches zero.
- **Server/network errors:** safe alert messages, values preserved, CTA becomes `Try again`; malformed success response never shows success.

## 7. Responsive Validation Results

### Initial page (pre-launch) — all 15 required viewports

All 15 required viewports (`320×700`, `360×800`, `375×812`, `390×844`, `430×932`, `768×1024`, `820×1180`, `912×1368`, `1024×768`, `1152×864`, `1280×800`, `1366×768`, `1440×900`, `1536×960`, `1920×1080`) rendered with **no horizontal overflow**, a single H1, launch promotion panel, live countdown, and registration form. Desktop 1024–1920 viewports show both columns; tablet/mobile stack cleanly.

Priority viewport measurements (pre-launch):

| Viewport | H1      | Hero CTA `Reserve your place` | Launch promo panel                                              | Countdown         | Form card                                                                 | Horizontal overflow |
| -------- | ------- | ----------------------------- | --------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------- | ------------------- |
| 1440×900 | 139–246 | 332–380 (visible)             | 400–823 (fully visible)                                         | 607–691 (visible) | 101–619 (fully visible; submit 479–527)                                   | No                  |
| 1366×768 | 139–246 | 332–380 (visible)             | 400–823 (countdown/offer visible; disclaimer extends below 768) | 607–691 (visible) | 101–619 (fully visible; submit 479–527)                                   | No                  |
| 1280×800 | 139–246 | 332–380 (visible)             | 400–823 (countdown/offer visible; bottom 23px below fold)       | 607–691 (visible) | 101–619 (fully visible; submit 479–527)                                   | No                  |
| 390×844  | 122–186 | 259–303 (visible)             | 319–747 (fully visible)                                         | 520–574 (visible) | 771–1244 (top visible below promo)                                        | No                  |
| 375×812  | 122–186 | 259–303 (visible)             | 319–765 (fully visible)                                         | 538–591 (visible) | 789–1321 (top visible)                                                    | No                  |
| 360×800  | 122–186 | 259–303 (visible)             | 319–765 (fully visible)                                         | 538–591 (visible) | 789–1321 (top visible)                                                    | No                  |
| 320×700  | 122–179 | 249–293 (visible)             | 309–796 (promo panel scrollable below fold)                     | 558–611 (visible) | 820–1352 (below initial viewport; hero CTA jumps directly to `#register`) | No                  |

At mobile 390/375/360 the entire promo/offer/countdown and the hero CTA are visible before the form; at 320×700 the hero copy, offer headline, countdown, and `Reserve your place` CTA are all visible first screen. The `Reserve your place` anchor was browser-tested: clicking it set `#register` and scrolled to the form (`scrollY: 619`, form top ~152px accounting for sticky header/scroll margin).

### Post-launch behavior (runtime clock override, no refresh)

Using `Date.now` override to `2027-01-01T00:00:01+05:30` + focus/resize sync at all 7 priority viewports:

- Shared countdown shows `0 / 00 / 00 / 00`.
- Desktop header restored `Log in` + `Get started →`; mobile drawer contains `Log in` and `Get started` at 320–390.
- Footer restored `Log in`.
- Form remains present and enabled; no horizontal overflow.
- Screenshots: `/tmp/opencode/phase4d-screens/waitlist-postlaunch-<size>.jpg`.

### Post-launch policy note (owner decision requested)

The previous `/waitlist` route had **no client-side launch/cutoff gate**: it always rendered the form and relied on the backend to return `410 WAITLIST_REGISTRATION_CLOSED` after the cutoff. Phase 4D preserves that authoritative behavior; the shared launch clock drives only the countdown and public guest navigation visibility. If product wants `/waitlist` to show a dedicated closed/launched view automatically at launch without attempting submission, that is a new business-rule change requiring approval; no such client gate was added.

### Mocked states — all 7 priority viewports

Request interception was injected at browser page level for `POST /api/v1/waitlist` only; no real backend/DB/email/registration occurred. Every state was checked at all 7 priority viewports:

| State                            | Visual/logic result                                                                                                                                                                 | Horizontal overflow |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Validation                       | 2 field alerts; 48px CTA remains visible at all priority viewports; no request sent                                                                                                 | None                |
| Loading                          | `Joining waitlist...`, disabled CTA + `aria-busy`; request payload recorded                                                                                                         | None                |
| Success                          | `data-outcome="registered"`, "You're on the list!", queued-for-delivery copy; card fully visible at 390/375/1440/1366/1280; taller 320/360 cards scroll vertically without overflow | None                |
| Duplicate                        | `data-outcome="duplicate"`, "This email is already on the waitlist", no new email queued; fits all priority viewports                                                               | None                |
| Rate limit (429, Retry-After 45) | Status message, `Try again in 45s`, disabled CTA; fits all priority viewports                                                                                                       | None                |
| Server error (500)               | Safe alert, values preserved, `Try again`; no false success                                                                                                                         | None                |
| Closed (410)                     | Closed card with cutoff/launch reminder; no form; no retry; fits all priority viewports                                                                                             | None                |

Representative state card bounds after scrolling to `#register`:

- 1440×900: validation 88–650, loading 88–606, success 88–608, duplicate 88–405, rate-limit 88–674, closed 88–359.
- 390×844: validation 88–605, loading 88–561, success 88–768, duplicate 88–450, rate-limit 88–648, closed 88–456.
- 320×700: validation 88–664, loading 88–620, success 88–955 (scrollable), duplicate 88–542, rate-limit 88–708, server error 88–730, closed 88–482.

## 8. Screenshots and Locations

Directory: `/tmp/opencode/phase4d-screens/`  
Manifest: `/tmp/opencode/phase4d-screens/manifest.json`

Captured screenshots:

- **Initial page at all 7 priority viewports:** `waitlist-1440x900.jpg`, `waitlist-1366x768.jpg`, `waitlist-1280x800.jpg`, `waitlist-390x844.jpg`, `waitlist-375x812.jpg`, `waitlist-360x800.jpg`, `waitlist-320x700.jpg`, plus full-page `waitlist-full-1440x900.jpg`, `waitlist-full-390x844.jpg`, `waitlist-full-320x700.jpg`.
- **Post-launch at all 7 priority viewports:** `waitlist-postlaunch-<size>.jpg`.
- **Reduced motion at all 7 priority viewports:** `waitlist-reduced-motion-<size>.jpg`.
- **Mocked states at all 7 priority viewports:** `waitlist-state-{validation,loading,success,duplicate,rate-limit,server-error}-<size>.jpg`; closed state `waitlist-state-closed-{1440x900,390x844,320x700}.jpg`; full-state screenshots `waitlist-state-success-full-{390x844,320x700}.jpg`, `waitlist-state-duplicate-full-{390x844,320x700}.jpg`.
- **Homepage-to-waitlist journey success:** `journey-success-1440x900.jpg`, `journey-success-390x844.jpg`.

Visually inspected representative screenshots:

- Initial desktop `waitlist-1440x900.jpg`, `waitlist-1366x768.jpg`, `waitlist-1280x800.jpg` and mobile `waitlist-390x844.jpg`, `waitlist-375x812.jpg`, `waitlist-360x800.jpg`, `waitlist-320x700.jpg`.
- Full-page `waitlist-full-1440x900.jpg`, `waitlist-full-320x700.jpg`.
- Validation, loading, success, duplicate, rate-limit, and closed states at 390×844/320×700/1440×900, plus success full 320.
- Post-launch 1440×900 and 390×844; reduced-motion 390×844; journey success 1440×900 and 390×844.

## 9. Homepage-to-Waitlist Journey Verification

Mocked browser journey at both 1440×900 and 390×844:

1. Open `/` pre-launch: announcement and countdown present; launch card CTA fully visible; CTA text `Join the Waitlist`.
2. Click the launch card `Join the Waitlist` link → navigates to `/waitlist` (`waitlistUrl: "/waitlist"`).
3. Waitlist page shows new hero, dark promotion panel, shared countdown, and form.
4. Enter `Journey Tester` / `journey@example.com`; submit with mocked success response (`REGISTERED` + `QUEUED`).
5. Recorded request payload exactly `{ name: "Journey Tester", email: "journey@example.com", source: "WAITLIST_PAGE" }`; form removed; outcome `registered`; success state displayed with queued-for-delivery wording; no horizontal overflow.
6. Journey success screenshots saved at `journey-success-1440x900.jpg` and `journey-success-390x844.jpg`.

## 10. Automated Validation Results

| Check                           | Result                                                                                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run typecheck`             | **PASS** — exit 0                                                                                                                               |
| `npm run lint`                  | **PASS** — exit 0                                                                                                                               |
| Prettier check on changed files | **PASS**                                                                                                                                        |
| Waitlist-focused tests          | **PASS** — `page.test.ts` (3), `WaitlistRegistrationForm.test.ts` (10), API/form/retry/copy tests (36) = 49 targeted waitlist/API tests passing |
| Full `npm test`                 | **PASS** — 52 test files, 237 tests passed                                                                                                      |
| `npm run build`                 | **PASS** — compiled, TypeScript passed, 18 static pages generated including `/waitlist`                                                         |

New/updated test coverage includes pre-launch layout/copy/countdown integration, launch date, form fields and CTA, required/email validation, exact request payload, loading/double-submit prevention, REGISTERED/QUEUED success wording, duplicate NOT_QUEUED wording, rate-limit Retry-After fallback/countdown, HTTP 410 closed state, network/server/malformed error handling, pre/post launch navigation state, mobile navigation drawer guest-action gating, and motion class presence/no hidden content. Shared `launchState.test.ts` continues to verify the single launch timer and exact boundary behavior.

## 11. Outstanding Limitations

- **Post-launch waitlist state requires product approval if behavior beyond existing backend 410 is desired.** Current route intentionally keeps the form always available and lets the backend return `WAITLIST_REGISTRATION_CLOSED` after cutoff; documented in Section 7.
- **Local browser validation only:** Chrome 146 local dev screenshots at required viewports; not tested on real iOS/Android devices or other browsers.
- **Initial mobile viewport:** at 320×700 the form fields begin below the fold (y=820); the hero offer, countdown, and prominent `Reserve your place` jump CTA are visible in the first screen. At 390×844 the full dark launch panel is visible and the form card starts at the lower edge; registration remains immediately reachable via the hero CTA and is the next section.
- **Desktop offer panel height:** at 1366×768 and 1280×800 the bottom fine-print disclaimer extends slightly below the fold, while headline, promotion clarification, countdown, launch date, cutoff, and full registration form are visible; page scrolls normally.
- **Success card at 320/360:** the complete success content is taller than the viewport (867px at 320 / 726px at 360) and scrolls vertically; it has no horizontal overflow and all content is reachable.
- **No real registration/email/database:** success, duplicate, rate-limit, server-error, and closed states were browser-validated with mocked `POST /api/v1/waitlist` responses. Real backend registration was not performed to avoid creating waitlist records or sending email.
- No production deployment/live readiness claim is made.
