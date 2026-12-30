# Customer Platform — Phase 4 Homepage Launch-State Redesign Report

Date: 2026-12-23  
Repository: `/home/codedrill/dutt/customer-platform`  
Branch (unchanged): `waitlist-integration-2027`  
HEAD (unchanged): `96b3d962dabc48a4e4a77fef03aa14ffd439930b`

## Final Verdict

**`HOMEPAGE LAUNCH-STATE REDESIGN IMPLEMENTED — VALIDATION PASSED`**

This verdict covers local implementation and validation only. Production deployment/live readiness is not claimed solely from local tests/build, and no backend business logic or APIs were changed.

## 1. Files Inspected

- `src/app/(public)/page.tsx`
- `src/home/index.tsx`
- `src/home/components/Home.tsx`
- `src/home/components/Hero.tsx`
- `src/home/components/LaunchAnnouncement.tsx`
- `src/home/components/HeroDeliveryIllustration.tsx`
- `src/home/components/AudienceSection.tsx`
- `src/home/components/CTA.tsx`
- `src/home/components/HowItWorks.tsx`
- `src/header/components/Header.tsx`
- `src/footer/components/Footer.tsx`
- `src/common/components/PublicPageShell.tsx`
- `src/stores/auth.store.ts`
- `src/home/components/LaunchAnnouncement.test.ts`
- `src/app/(public)/waitlist/page.test.ts`
- `src/waitlist/index.tsx`, `src/waitlist/paths.ts`, `src/waitlist/waitlistCopy.ts`
- `src/app/globals.css` and existing responsive/theme conventions
- `vitest.config.ts` (tests must be `.test.ts` in `src/**`)
- `package.json`, `next.config.ts` context; no shared launch-date utility existed for the homepage.

## 2. Files Modified / Added

### Added

| File                                      | Purpose                                                                                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/home/launchState.ts`                 | Single authoritative homepage launch timestamp, boundary/countdown helpers, and the one shared `useHomepageLaunchState` clock hook.             |
| `src/home/components/LaunchCountdown.tsx` | Pure presentational countdown grid receiving `remainingMs` from the shared hook; no independent timer.                                          |
| `src/home/launchState.test.ts`            | Timestamp, countdown math/zero-padding, exact-boundary, late-callback, visibility-resume, single-timer, cleanup, and pre-hydration-shell tests. |
| `src/header/components/Header.test.ts`    | Desktop/mobile pre-launch hidden Login/Get started tests and post-launch revealed navigation tests.                                             |
| `src/home/components/Home.test.ts`        | Full homepage integration tests for pre-launch, exact transition at launch, and already-launched states.                                        |

### Modified

| File                                             | Change                                                                                                                                                                                                                                                                  |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/home/components/Home.tsx`                   | Calls the shared `useHomepageLaunchState` hook once; conditionally renders the announcement only before launch; passes launch state to Header, Hero, AudienceSection, CTA, and Footer.                                                                                  |
| `src/home/components/Hero.tsx`                   | Redesigned to a centered single-column composition (centered copy, retained delivery illustration, three centered benefit cards, centered actions). Pre-launch primary CTA is a `Join the Waitlist` link to `/waitlist`; post-launch restores the `Get started` button. |
| `src/home/components/LaunchAnnouncement.tsx`     | Redesigned as a full-width dark centered section below the hero, with the exact kicker/heading, offer/cutoff/eligibility copy, integrated countdown, and waitlist CTA. Launch-date labels show only `January 1, 2027`.                                                  |
| `src/home/components/AudienceSection.tsx`        | Pre-launch card actions become `Join the Waitlist` links to `/waitlist`; post-launch restores `Get started` buttons.                                                                                                                                                    |
| `src/home/components/CTA.tsx`                    | Pre-launch bottom CTA becomes `Join the Waitlist` link to `/waitlist`; post-launch restores `Get started` button.                                                                                                                                                       |
| `src/header/components/Header.tsx`               | Adds `showGuestActions` prop (default `true`) and conditionally omits guest action controls entirely—not merely visually—from desktop navigation, mobile drawer, and responsive layouts before launch. Logo and informational nav links are preserved.                  |
| `src/footer/components/Footer.tsx`               | Adds `showAccountActions` prop (default `true`) so homepage pre-launch also hides duplicated footer Login/Get started actions; post-launch restores them and the four-column grid.                                                                                      |
| `src/home/components/LaunchAnnouncement.test.ts` | Updated for redesigned copy/countdown/hero-adjacent layout while retaining date/promotion/cutoff/disclaimer/link/no-form assertions and adding countdown tests.                                                                                                         |

`src/home/index.tsx` and `src/app/(public)/page.tsx` were inspected and ultimately have **no net diff**; the page still renders the homepage client component with deterministic SSR behavior and no impure `Date.now()` call during render.

## 3. Final Layout and Component Structure

```
HomePage
├── Header (homepage passes showGuestActions={isPostLaunch})
├── main
│   ├── Hero (centered; isPostLaunch controls Join the Waitlist vs Get started)
│   ├── LaunchAnnouncement (rendered only while !isPostLaunch; receives shared remainingMs)
│   │   └── LaunchCountdown (presentational only)
│   ├── HowItWorks (unchanged)
│   ├── AudienceSection (isPostLaunch controls Get started vs Join the Waitlist)
│   └── CTA (isPostLaunch controls Get started vs Join the Waitlist)
├── Footer (homepage passes showAccountActions={isPostLaunch})
└── AuthModal (existing behavior preserved)
```

- The hero and launch section now share one centered, continuous cream → dark composition directly beneath the hero. The old left-aligned hero plus detached rounded banner arrangement is removed.
- The dark launch section uses the existing orange (`#FF6B0A`), dark (`#171717`), and white palette with subtle radial glows.
- Benefits remain the same three product messages: Local pickup and delivery; Transparent delivery quotes; Automatic partner selection.
- The delivery illustration remains in the centered hero (`HeroDeliveryIllustration`).
- No unrelated global styles were modified.

## 4. Launch Timestamp Implementation

In `src/home/launchState.ts`:

- `HOMEPAGE_LAUNCH_AT_ISO = "2027-01-01T00:00:00+05:30"` (exact required IST instant).
- Equivalent UTC verified by tests: `new Date(HOMEPAGE_LAUNCH_AT_ISO).toISOString() === "2026-12-31T18:30:00.000Z"`.
- `HOMEPAGE_LAUNCH_AT_MS = Date.parse(HOMEPAGE_LAUNCH_AT_ISO)` is the single comparison value.
- `HOMEPAGE_LAUNCH_DATE_LABEL = "January 1, 2027"`; launch labels use this/`WAITLIST_DISPLAY_COPY.launchDate`, never milliseconds, seconds, or the full ISO timestamp.
- `isAtOrAfterHomepageLaunch(nowMs)` is `true` at `nowMs >= HOMEPAGE_LAUNCH_AT_MS`, `false` below it and for non-finite values.
- `getHomepageLaunchRemainingMs(nowMs)` clamps negative/non-finite values safely to zero.
- Countdown helpers derive days/hours/minutes/seconds from remaining milliseconds without relying on visitor-local midnight.

`HomePage` invokes `useHomepageLaunchState()` once; Header, Hero, LaunchAnnouncement, LaunchCountdown, AudienceSection, CTA, and Footer all consume that single state/props. No component has a separate clock, launch threshold, or navigation timer.

## 5. Pre-Launch and Post-Launch Behavior

### Pre-launch (`now < 2027-01-01T00:00:00+05:30`)

- Desktop and mobile header: **no Login or Get started controls rendered at all**; logo and informational navigation remain.
- Footer: Account column/Login/Get started hidden on homepage.
- Hero: centered; primary action is `Join the Waitlist` linking to `/waitlist`; secondary `How it works` retained.
- AudienceSection cards and bottom CTA: waitlist-only `Join the Waitlist` links to `/waitlist` instead of signup `Get started` buttons.
- `LaunchAnnouncement` is visible directly below the hero:
  - Kicker: `DOOT — WAITLIST LAUNCH 2027`
  - Heading: `We're launching January 1, 2027`
  - Copy accurately states eligible waitlist registrations receive a `5% platform fee` on eligible bookings, explicitly clarifies it is **not a discount on the entire booking amount**, shows promotion period `January 1 through March 31, 2027, inclusive IST`, registration cutoff `December 31, 2026, 23:59:59.999 IST`, and states joining does not guarantee promotional eligibility and Doot's backend determines eligibility.
  - Countdown, date facts, and `Join the Waitlist` CTA are visible; no duplicate form/input exists in the announcement.

### At or after launch (`now >= 2027-01-01T00:00:00+05:30`)

Without refresh, deployment, flag, DB update, or user action:

1. `LaunchAnnouncement` (and contained countdown) unmounts.
2. Header reveals `Log in` and `Get started` in desktop and mobile navigation.
3. Footer reveals the Account column with `Log in` and `Get started`.
4. Hero restores the normal `Get started` button and removes its waitlist CTA.
5. Audience cards and bottom CTA restore `Get started` buttons.
6. Centered hero remains balanced; HowItWorks/Audience/CTA remain unchanged structurally.

`/waitlist` route and its registration implementation were not deleted or modified; other public pages using `PublicPageShell` retain their existing Header/Footer defaults.

## 6. Countdown Implementation

- `LaunchCountdown` receives `remainingMs: number | null` from the single hook; it owns no timer or `Date.now()` call.
- Displays Days, Hours, Minutes, Seconds in a responsive 2×2 mobile / 4-column desktop grid.
- `getHomepageLaunchCountdown` uses ceil remaining seconds for non-zero time, then splits into days/hours/minutes/seconds.
- Hours, minutes, and seconds are zero-padded (`formatHomepageCountdownUnit`); days display as an integer.
- Negative/zero/non-numeric remaining values clamp safely to zero (`0`, `00`, `00`, `00`).
- Before client clock hydration, `remainingMs === null` displays `--` placeholders with `role="timer"` and `aria-label="Launch countdown loading"`; once hydrated, live values and accessible label update.
- Countdown container uses `role="timer"` and `aria-live="off"` to avoid per-second screen-reader spam.

## 7. Hydration and Clock Strategy

- `useHomepageLaunchState` starts with `nowMs = null` on both server and initial client render, producing a deterministic pre-launch shell and placeholder countdown. This avoids calling `Date.now()` during render and eliminates server/client clock text mismatches (ESLint purity rule also enforces no impure render call).
- `useEffect` immediately syncs `nowMs` from `Date.now()` after mount, so an already-launched visitor transitions to post-launch immediately after hydration. The page route remains statically generated from a deterministic pre-launch HTML snapshot; no server `Date.now()` render call is made.
- Pre-launch updates use **one recursive `window.setTimeout`** scheduled for `min(1000ms, remainingMs)`; each callback reads `Date.now()` fresh rather than assuming the prior interval was accurate. At the last sub-second interval it wakes at the exact launch boundary and unmounts the countdown via the same state update.
- Once `now >= launch`, no further timer is scheduled.
- `visibilitychange`, `focus`, and `pageshow` handlers trigger immediate recalculation whenever the page is visible; hidden-state visibility events do not update. This handles suspended/background tabs and delayed timer callbacks.
- Cleanup clears the timeout and removes all listeners on unmount.
- The hook/test setup never trusts the client clock for backend eligibility/pricing; backend policy remains authoritative.

## 8. Tests and Results

### Tests added/updated

- `src/home/launchState.test.ts`: timestamp equivalence, boundary comparisons, clamped remaining/countdown math, zero-padding, one-timer scheduling, exact one-millisecond transition, late timer callback, hidden→visible tab resume, unmount cleanup, deterministic pre-hydration shell.
- `src/home/components/LaunchAnnouncement.test.ts`: redesigned copy, exact launch-date label/no full timestamp, 5%/promotion/cutoff/backend disclaimer, countdown values/zero-padding/placeholder/negative clamp, accessible `/waitlist` CTA, no form/input.
- `src/header/components/Header.test.ts`: pre-launch desktop and open mobile drawer omit Login/Get started while informational links/logo remain; post-launch both desktop and mobile show them.
- `src/home/components/Home.test.ts`: full homepage pre-launch (announcement/countdown/hero/audience/CTA waitlist actions, global absence of Login/Get started), exact boundary auto-transition, and already-launched controls/absence of announcement/timer.
- Existing Waitlist page/API/form tests remain unchanged and passing.

### Executed validation

| Check                                                                      | Result                                                                       |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run typecheck`                                                        | **PASS** — exit 0                                                            |
| `npm run lint`                                                             | **PASS** — exit 0                                                            |
| Prettier check on all changed/new files                                    | **PASS** after formatting changed files only                                 |
| Focused Vitest run (`launchState`, `LaunchAnnouncement`, `Home`, `Header`) | **PASS** — 4 files, 19 tests passed                                          |
| Full `npm test`                                                            | **PASS** — 46 files, 225 tests passed; 0 failed                              |
| `npm run build` (`NODE_ENV=production next build`)                         | **PASS** — compiled; 18 static pages generated including `/` and `/waitlist` |

## 9. Desktop/Mobile Visual Validation

### Desktop browser inspection (performed)

Using the attached in-app browser on `http://localhost:3000/` at the available desktop viewport (`1000×700`, content client width `985`):

- **Pre-launch (actual current date Dec 23, 2026):** announcement visible; live countdown values populated (`8 days, 13 hours, 23 minutes, 46 seconds` observed); header text contained only `Doot`, informational links, no `Log in`/`Get started`; hero CTA was `Join the Waitlist`; `scrollWidth === clientWidth` (`985`), **no horizontal overflow**. Full-page screenshot captured and reviewed; centered hero + dark launch section + countdown + waitlist CTAs rendered as intended.
- **Post-launch (runtime browser clock override to the launch instant, then focus/visibility sync, without code changes):** announcement and timer removed; header/footer `Log in` and `Get started` revealed; hero and lower CTA/audience buttons showed `Get started`; no `/waitlist` link inside hero; `scrollWidth === clientWidth` (`985`), **no horizontal overflow**. Full-page screenshot captured and reviewed.
- Browser console: no launch/homepage runtime errors observed; one existing unrelated CSP console error for Google Identity stylesheet (`https://accounts.google.com/gsi/style`) was present.

### Mobile visual validation (limitation)

- The in-app browser tool exposed desktop screenshot/capture but **did not support viewport resizing/device emulation** (`window.resizeTo(390, 844)` left the viewport at `1000×700`). Therefore **mobile screenshots were not captured and are not claimed**.
- Mobile behavior was verified through source responsive classes (2×2 countdown grid, stacked mobile hero actions, responsive section padding, hidden desktop nav with mobile drawer) and `Header.test.ts`, which opens the actual mobile drawer and asserts Login/Get started are absent pre-launch and present post-launch.

## 10. Remaining Limitations

- **Hydration shell:** static server HTML is a deterministic pre-launch shell with `--` countdown placeholders; a post-launch visitor receives post-launch state immediately after client hydration without refresh. This is intentional to avoid SSR/client clock mismatches.
- **Mobile screenshot QA:** not performed due no viewport emulation support; source-level responsive verification and DOM/mobile-menu tests passed.
- **Other public pages:** `PublicPageShell` (`/waitlist`, `/help`, `/safety-compliance`) keeps its existing Header/Footer defaults; launch hiding applies to the homepage as scoped.
- **Existing unrelated console CSP item:** Google Identity stylesheet CSP message remains pre-existing and was not changed in this homepage phase.
- **Production readiness not claimed:** local tests/build and desktop browser inspection passed, but production deployment/config monitoring, visual QA across recommended real device matrix, and any operational rollout remain for owner validation.
- No backend code, database schema, Waitlist API contract, cutoff/eligibility/pricing rules, GST, `.env*`, or global stylesheet were modified. `src/app/globals.css` SHA-256 remains `96d8ff03109024a418dde5245101c66491eed432a4a740b6b5fde453f120d7ba`. No new dependency was introduced.

## 11. Git/Workspace Safety

- No branch switch, staging, commit, push, merge, rebase, reset, clean, stash, or worktree removal occurred.
- All pre-existing staged/unstaged/untracked work was preserved.
- Existing `.env*` files were not modified; no secrets printed.
- Only Customer Platform files listed above and this report were changed/created.
