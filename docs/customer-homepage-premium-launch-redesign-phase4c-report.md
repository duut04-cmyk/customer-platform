# Customer Platform — Phase 4C Premium Homepage Hero & Launch Experience Report

Date: 2026-12-23  
Repository: `/home/codedrill/dutt/customer-platform`  
Branch (unchanged): `waitlist-integration-2027`  
HEAD (unchanged): `96b3d962dabc48a4e4a77fef03aa14ffd439930b`

## Final Verdict

**`PREMIUM HOMEPAGE REDESIGN COMPLETE — FIRST-SCREEN REQUIREMENTS PASSED`**

The homepage now presents the Waitlist Launch 2027 announcement, live countdown, eligibility details, and Join the Waitlist CTA inside the hero composition. At every priority viewport the full launch card is visible without scrolling, with no horizontal overflow. Pre-launch and post-launch states were browser-verified with runtime clock control, and reduced-motion behavior was verified separately.

## 1. Previous Design Problems

The previous homepage structure (`Home.tsx` rendered `<Hero />` followed by `<LaunchAnnouncement />`) produced the issues identified in the brief:

- Centered headline with a large centered phone illustration occupying the visual center.
- Benefits strip and hero action buttons added vertical height before the launch announcement.
- The launch announcement was a separate section positioned **after** the hero, below the initial viewport at desktop and mobile sizes.
- The dark announcement used oversized vertical padding and stacked info cards, making it a long disclosure section rather than a first-screen product-launch moment.
- No deliberate entrance/ambient motion for the hero or launch card.
- A large empty gap remained around the hero/announcement transition on desktop screens.

## 2. New Design Structure

The homepage is now a single first-screen product-launch composition:

```text
Header (unchanged launch-state navigation behavior)
Hero (#home)
├── Ambient cream background + orange radial glows + subtle route line
├── Eyebrow badge: LOCAL DELIVERY, SIMPLIFIED
├── Headline: Your city. Your deliveries. One simpler way.
├── Concise supporting description
├── LaunchAnnouncement (#waitlist-launch) — pre-launch only
│   ├── Eyebrow: DOOT — WAITLIST LAUNCH 2027
│   ├── Heading: Something better is arriving.
│   ├── Launch line: We're launching January 1, 2027.
│   ├── Promo: Get a 5% platform fee on eligible bookings — not a discount on the entire booking amount.
│   ├── Countdown: 4-column Days / Hours / Minutes / Seconds
│   ├── Promotion period + Registration cutoff
│   ├── Eligibility disclaimer
│   └── Join the Waitlist CTA → /waitlist
└── Benefits strip (below card on desktop/tablet; hidden before launch on narrow mobile to protect first-screen fit)
```

Post-launch, `LaunchAnnouncement` and the countdown unmount. The hero then shows the normal **Get started** button, **How it works** link, and the benefits strip, retaining a balanced centered composition.

Key layout decisions:

- The announcement is a dark near-black/orange launch panel with layered radial glows, a faint grid, a dashed route accent, gradient top border, and a two-column desktop layout (launch message left; countdown, facts, disclaimer, CTA right).
- The phone illustration is removed from the first-screen hero composition so it no longer competes with the launch card. `HeroDeliveryIllustration.tsx` remains in the repository unused; no asset/dependency was added.
- The launch card is constrained to `max-w-5xl` (1024px), preventing desktop/wide stretching.
- Mobile uses an intentionally compact typography and spacing scale, four countdown units in one row, compact facts rows, and a full-width 44px CTA.
- Existing `HowItWorks`, `AudienceSection`, `CTA`, `Footer`, and header/footer launch-state behavior remain preserved.

## 3. Files Changed

| File                                                               | Change                                                                                                                                                                    |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/home/components/Hero.tsx`                                     | New centered premium hero: ambient background/glows/route, new headline and concise description, children slot for launch card, post-launch action block, benefits strip. |
| `src/home/components/LaunchAnnouncement.tsx`                       | Redesigned as premium dark launch card with countdown, promo, period/cutoff, eligibility copy, and CTA.                                                                   |
| `src/home/components/LaunchCountdown.tsx`                          | Compact four-column countdown with per-digit transition class and responsive sizing.                                                                                      |
| `src/home/components/Home.tsx`                                     | Renders `LaunchAnnouncement` inside `Hero` as immediate below-copy content pre-launch; removes old separate announcement placement.                                       |
| `src/home/components/Home.test.ts`                                 | Updated/added tests for first-screen hero placement, countdown/CTA inside hero, and motion class/visibility guardrails.                                                   |
| `src/home/components/LaunchAnnouncement.test.ts`                   | Updated heading assertion and added CTA animation/visibility guard assertions.                                                                                            |
| `src/home/homeMotion.test.ts`                                      | New CSS-level regression test that homepage animations are gated behind `prefers-reduced-motion: no-preference` and reduced-motion overrides exist.                       |
| `src/app/globals.css`                                              | Narrowly scoped homepage motion classes/keyframes (`home-*`) and reduced-motion overrides; no unrelated style changes.                                                    |
| `docs/customer-homepage-premium-launch-redesign-phase4c-report.md` | This report.                                                                                                                                                              |

## 4. Motion Design Implemented

All animation is CSS-based; no new dependency or decorative JavaScript timer was introduced.

- **Hero entrance:** `.home-enter` on eyebrow/headline/description with a short upward fade (`home-rise`, 560ms, staggered 0/60/110ms).
- **Launch card entrance:** `.home-card-enter` on the card wrapper with a subtle fade/scale/rise (`home-card-in`, 600ms, 100ms delay).
- **Ambient background:** `.home-glow` / `.home-glow-delayed` drift slowly (`home-glow-drift`, 13s ease-in-out infinite) using transform-only animation; delayed layer offset for a subtle asynchronous glow.
- **Route accent:** `.home-route-path` dashed route line animates dash offset slowly (`home-route-dash`, 10s linear infinite) in hero and card backgrounds.
- **Countdown digits:** `.home-countdown-digit` fades/slides each changed digit (260ms) only; countdown cards themselves are never animated every second.
- **CTA interaction:** `.home-cta` transitions transform/background/shadow; hover lifts 2px with stronger orange shadow; pressed state scales down slightly; focus-visible outlines preserved.

### Visibility safety

- Base content is **never** hidden by CSS outside animation media blocks.
- Entrance keyframes start from non-zero opacity (`0.25` card, `0.35` hero) so the announcement is visible from the first frame and there is no blank/delayed first-screen state.
- Animations are defined only inside `@media (prefers-reduced-motion: no-preference)`.
- At 30ms after load (animations still running), measured state at 1440×900 and 320×700 had no horizontal overflow and the card already inside the viewport at partial opacity (`0.51`/`0.25`); after 600ms/1s all content settles at opacity `1`.

## 5. Reduced-Motion Behavior

In `src/app/globals.css`, under `@media (prefers-reduced-motion: reduce)`:

- Homepage entrance/glow/route/digit animations are not applied because their animation definitions live exclusively in the `no-preference` media query.
- `.home-cta` transition is removed and hover/active transforms are disabled.
- Existing global reduced-motion scroll behavior and legacy `.hero-float` handling remain intact.

Browser verification with CDP `prefers-reduced-motion: reduce` at `1440×900`, `390×844`, and `320×700`:

- `animation-name: none` for headline, card wrapper, card, CTA, glow, route, and countdown digit.
- `opacity: 1`, `visibility: visible` for all checked content.
- Full launch card remained visible in the first viewport; countdown values populated (not stuck at placeholders); no horizontal overflow.
- Screenshots: `/tmp/opencode/phase4c-screens/reduced-motion-{1440x900,390x844,320x700}.jpg`.

## 6. Countdown Implementation

- `src/home/launchState.ts` was **not modified**: the authoritative launch timestamp remains `2027-01-01T00:00:00+05:30`, one single recursive timeout updates launch state, visibility/focus/pageshow resync remains, and exact-boundary transition tests remain unchanged.
- `Home.tsx` calls `useHomepageLaunchState()` once and passes `remainingMs` to `LaunchAnnouncement` → `LaunchCountdown`.
- `LaunchCountdown` is presentational only: no timer, no `Date.now()`, zero-padded hours/minutes/seconds, days integer, deterministic `--` pre-hydration placeholders.
- Four units are rendered on one row at all breakpoints (`grid-cols-4`) with tabular numbers; `role="timer"` and `aria-live="off"` preserved.
- Browser run confirmed seconds update every second (`04 → 02`, etc.) while no duplicate countdown intervals exist (`launchState.test.ts` asserts one timer).

## 7. Exact Viewport Screenshot Evidence

All screenshots captured with local headless Chrome 146 against `http://localhost:3000` using `/tmp/opencode/cdp.mjs`. Manifest: `/tmp/opencode/phase4c-screens/manifest.json`.

Priority viewports — pre-launch and post-launch viewport screenshots:

- `/tmp/opencode/phase4c-screens/prelaunch-1440x900.jpg` / `postlaunch-1440x900.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-1366x768.jpg` / `postlaunch-1366x768.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-1280x800.jpg` / `postlaunch-1280x800.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-390x844.jpg` / `postlaunch-390x844.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-375x812.jpg` / `postlaunch-375x812.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-360x800.jpg` / `postlaunch-360x800.jpg`
- `/tmp/opencode/phase4c-screens/prelaunch-320x700.jpg` / `postlaunch-320x700.jpg`

Additional evidence:

- Full-page pre-launch: `prelaunch-full-1440x900.jpg`, `prelaunch-full-320x700.jpg`
- Reduced motion: `reduced-motion-1440x900.jpg`, `reduced-motion-390x844.jpg`, `reduced-motion-320x700.jpg`

### First-screen visibility results (pre-launch)

| Viewport | Header bottom | Launch card top–bottom | Card fully in viewport | Countdown bottom | CTA top–bottom | Horizontal overflow |
| -------- | ------------- | ---------------------- | ---------------------- | ---------------- | -------------- | ------------------- |
| 1440×900 | 65            | 344–656                | Yes                    | 478              | 575–623        | No                  |
| 1366×768 | 65            | 344–656                | Yes                    | 478              | 575–623        | No                  |
| 1280×800 | 65            | 344–656                | Yes                    | 478              | 575–623        | No                  |
| 390×844  | 65            | 262–680                | Yes                    | 498              | 623–667        | No                  |
| 375×812  | 65            | 262–680                | Yes                    | 498              | 623–667        | No                  |
| 360×800  | 65            | 262–680                | Yes                    | 498              | 623–667        | No                  |
| 320×700  | 65            | 247–651                | Yes                    | 474              | 594–638        | No                  |

Additional measured viewports (no dedicated screenshot required, all measured fully visible with no overflow): 430×932 (card bottom 606), 768×1024 (739), 820×1180 (739), 912×1368 (725), 1024×768 (640), 1152×864 (640), 1536×960 (656), 1920×1080 (656).

At every priority viewport the required copy check passed for: launch eyebrow, new headline, launch date `January 1, 2027`, `5% platform fee`, `not a discount on the entire booking amount`, promotion period, registration cutoff, eligibility disclaimer, and Doot backend eligibility statement. `scrollWidth` equaled `clientWidth` at all viewports (desktop client width reflects the scrollbar width).

### Visual inspection notes

- **Desktop (1440/1366/1280):** compact header, bold two-line hero headline with orange highlight, launch card appears as the dominant central dark panel; countdown units, facts, disclaimer, and wide orange CTA are all above the fold; benefits strip is visible below.
- **Mobile (390/375/360/320):** heading remains compact (3 lines), launch card follows immediately, countdown uses four readable units in one row, legal text fits without clipping, CTA is full-width 44px, and no horizontal scrollbar appears. At 320×700 the card bottom is 651px leaving 49px of breathing room.
- No decorative element overlays or hides text.

## 8. Pre-Launch / Post-Launch Browser Results

### Pre-launch (current date Dec 23, 2026)

- Announcement is inside `#home` immediately below hero copy; countdown and CTA are inside the initial viewport at all priority sizes.
- Header shows no `Log in` or `Get started` (tested; desktop header shows only logo + informational navigation).
- CTA text is `Join the Waitlist`, `href="/waitlist"`; browser click navigated to `/waitlist` (h1: `Be ready for the Doot launch.`).
- Countdown was live and changed after 1.1s at every viewport; one `[role="timer"]` only.

### Post-launch (runtime clock override, no refresh)

Using runtime `Date.now` override to `2027-01-01T00:00:01+05:30` and focus/resize sync:

- `#waitlist-launch` and `[role="timer"]` absent at all priority viewports.
- Desktop header restored `Log in` and `Get started`; mobile menu at 390/375/360/320 contained both `Log in` and `Get started`.
- Hero shows `Get started` button and `How it works` link; centered hero visually balanced (screen reviewed at 1440, 1366, 1280, 390, 320).
- No horizontal overflow at any priority viewport.

## 9. Automated Validation

| Check                                                                                        | Result                                                            |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `npm run typecheck`                                                                          | **PASS** — exit 0                                                 |
| `npm run lint`                                                                               | **PASS** — exit 0                                                 |
| Prettier check on changed files                                                              | **PASS**                                                          |
| Homepage-focused tests (`Home`, `LaunchAnnouncement`, `launchState`, `homeMotion`, `Header`) | **PASS** — 5 files / 23 tests                                     |
| Full `npm test`                                                                              | **PASS** — 52 files / 235 tests                                   |
| `npm run build`                                                                              | **PASS** — compiled, TypeScript passed, 18 static pages generated |

New/updated test coverage:

- `Home.test.ts` (5 tests): pre-launch announcement/countdown/copy, exact boundary transition, already-launched state, auth URL gating, and hero first-screen placement (announcement/timer/CTA inside `#home`, before `#how-it-works`, motion classes present, no hidden utility classes).
- `LaunchAnnouncement.test.ts` (5 tests): new heading `Something better is arriving.` plus launch-date copy, all policy/eligibility strings, countdown formatting/placeholders/clamping, single CTA link, CTA classes not hidden.
- `homeMotion.test.ts` (1 test): CSS checks ensuring homepage animations are only under `prefers-reduced-motion: no-preference` and reduced-motion CTA overrides exist.
- Existing `launchState.test.ts` (9 tests) and `Header.test.ts` (3 tests) remain passing, including single-timer/boundary/resume behavior.

## 10. Scope / Safety / Remaining Limitations

- Only homepage components/styles and the report were changed. No backend, database, Prisma schema/migration, Waitlist API, cutoff/eligibility/pricing rules, authentication behavior, `.env*`, or production service changes were made.
- No new dependency, Docker, real email, payment, account, or delivery operation was used.
- `src/app/globals.css` was modified only for narrowly scoped homepage-scoped `home-*` motion and reduced-motion rules; unrelated styles were preserved.
- No staging, commit, push, merge, rebase, reset, clean, stash, branch switch, worktree removal, or deployment occurred. All pre-existing changes were preserved.
- Validation is local development browser + Vitest/build only; no live/production deployment claim is made. Animations were tested in Chrome, not across all browsers/hardware. Real calendar-date waiting to 2027 was not performed; boundary behavior is covered by fake-timer unit tests and runtime clock override in browser.
