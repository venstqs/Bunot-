# Handoff log

Newest entry on top. Contract requests stay in their section until Claude Code answers them.

## Contract requests

None open.

## 2026-12-24, Claude Code: a livelier README

The user asked for more in the GitHub README. No code changed.

- New: an animated banner (`docs/images/banner.svg`, from the site's own Barrio art), films of the draw and Reveal Night with a made-up family, a party night checklist, two diagrams and a FAQ.
- `docs/images/tv.png` is gone; `reveal.gif` replaces it.

## 2026-12-23, Claude Code: the organizer's own PIN, contract 2.1.0

Nobody could reset the organizer's PIN, and Party Mode signs the organizer out of the phone. One who had forgotten it would have been locked out for good, with no way to start Reveal Night. This edits Antigravity's folders again.

Live at https://bunot-seven.vercel.app since 2026-12-23.

**Shipped**
- **Contract 2.1.0:** `updateRoom({ myPin })` gives the organizer a new PIN. It needs no old PIN, only a phone that is still logged in. It lifts a lock, keeps that phone in and signs their other ones out. The mock does the same. No database change.
- **Party Mode** asks the organizer for their PIN before it signs them out, and "I forgot it" lets them choose a new one there. Nobody else is asked, since the organizer can reset theirs.
- **Organizer page:** a "Your PIN" section with "Choose a new PIN".
- **Log out** asks the organizer first.
- The PIN screen used to tell the organizer to ask the organizer. Now it says where to choose a new one. After 5 wrong tries it only tells them to wait.
- **Browser tests** wait up to 15 seconds instead of 5 to 8. Chrome on Windows holds the page still while the speakers start, for up to 10 seconds when the computer is busy, and tests gave up on a draw that was still going. The bowl keeps mixing on screen meanwhile (filmed), so for people it only means a longer mix.

**Known limit**
- An organizer who forgot their PIN and has no phone logged in can't be let back in.

**For Antigravity to test**
- The number pad inside the organizer page, on a real phone.

## 2026-12-23, Claude Code: Party Mode, older TVs and iPhones, crash screens

The user said to continue with what the plan still had open, so this again edits Antigravity's folders. No contract, API or database change.

**Shipped**
- **Party Mode**, `/r/[code]/party`, linked from the organizer page once names are drawn. One phone goes around: tap a name or "Let the phone pick", PIN, slip, "Hide it and pass it on". Every turn starts with that person's own PIN and ends signed out. A grown-up draws for their kids right after their own slip. Who has drawn is kept on that phone only, because the room never says who has looked.
- **TVs from 2020 on.** They keep the browser they were sold with, back to Chrome 68, and used to show plain text or a blank page. See "Old browsers" below.
- **Crash screens**, `error.tsx` and `global-error.tsx`: "Something broke here", with a reload button.
- A browser that can't run the site at all says so after 12 seconds, instead of doing nothing.
- Words typed before a slow page finished loading are kept. They used to vanish, and "Next" stayed off.
- Sound can't hold up the draw or Reveal Night any more. Chrome freezes the page while it reaches the speakers for the first time: 0.6 s on a laptop, over 2 s on a busy one. `sound.ts` now lets the screen change first.
- The four empty PIN dots were almost invisible (2.7:1). They are now 9.5:1.
- The countdown was missing on iPhones with iOS 16, which write dates in another order. `src/lib/today.ts` is now the only place that works out today's date.

**Old browsers: what to know before editing screens**
- Tailwind is still written as usual. `postcss.old-browsers.mjs` rewrites its output, `next.old-browsers.ts` fixes the scripts, both during `pnpm build`, and `earlyScript.ts` fills in what Chrome 68 lacks.
- The rewrite removes `@layer`, so a class now beats a plain `h1` or `p` rule in `globals.css`.
- Inline `style` is not rewritten. Use classes for `inset`, `clamp()` and other new CSS.
- `node scripts/old-browser.mjs <old chrome.exe>` plays a whole room in one of those versions. The top of the file says which TV has which.
- Vercel's automatic attack protection sometimes stops Chrome 87 (LG TVs from 2022) when a page opens. An ordinary browser passes that check by itself within seconds, and once a page is open nothing is stopped. A browser run by a script never passes, so on the live site `old-browser.mjs` can fail with that version.

**Checked**
- Whole game in Chrome 68, 69, 76, 79, 85, 87, 94 and 108 (Samsung and LG TVs from 2020 to 2024) and in Safari 15.4 (iPhone 7). Every browser test in current Chrome, Safari 16.4 (iPhone 8) and Safari 27.2.
- On the live site: both full games and Party Mode in current Chrome, and the whole game in Chrome 68.
- Names drawn on the day itself, and a Reveal Night that starts or ends after midnight while the daily job runs.
- All of it on a laptop. The two older Safari test builds draw every font at its thinnest, so how the lettering looks there is unchecked.

Live at https://bunot-seven.vercel.app since 2026-12-23.

**For Antigravity to test**
- Reveal Night on a real smart TV, and Party Mode on a real iPhone.
- Reveal Night from a laptop on the TV's HDMI, with the sound on.
- New specs: `party.spec.ts` and `bad-luck.spec.ts`. Shared steps moved to `helpers.ts`.

**Not done**
- Error tracking beyond Vercel logs, database backups, and the 200-room load test.

## 2026-12-23, Claude Code: decorations and small features

Asked for by the user, including the edits in Antigravity's folders. Screens only: no contract, API or database change.

**Shipped**
- `src/components/decor/Decor.tsx`: snowfall, the barrio above the footer, holly. The header lights twinkle. Snow and twinkling stop with Big text and with reduced motion.
- Family tree on the waiting screen: each player is an ornament that lights up on joining.
- "Sleeps until gifts", counted in the room's timezone.
- Gift checklist on My person. Saved in that phone's localStorage by room and player, and it never holds a name.
- QR code on the organizer page, drawn in the browser (`qrcode-generator`, MIT).
- Sounds made with Web Audio (`src/components/lib/sound.ts`), with an on/off switch. The TV needs one tap on "Turn on the sound".
- TV: drumroll, then the real Santa's name with confetti.
- Live at https://bunot-seven.vercel.app since 2026-12-23. Both walkthroughs pass there.
- `playwright.config.ts`: traces no longer record a film. The snow never holds still, and filming it slowed the tests until they failed. DOM snapshots are still kept.

**For Antigravity to test**
- Snow on an old Android and a smart TV: is it smooth?
- Sound on iPhone, with the ringer switch both ways.

## 2026-12-22, Claude Code: bowl draw, optional rules, households, contract 2.0.0

All three were asked for by the user, including the edits in Antigravity's folders.

**Shipped**
- `DrawStage` in `src/components/ui/`: slips tumble in a bowl, one rises out, a pause, it unfolds with confetti. The first look only; after that the slip just unfolds. With reduced motion it opens straight away. The homepage demo uses it too.
- Budget (off by default), wishlists, and hints and guesses can each be turned off, in `/new` and on the organizer page.
- Households: people in the same one never draw each other. Separate pairs still work.

**Contract 2.0.0 (breaking):** `RoomSummary.budgetPhp` can be null, `hulaDays` can be 0. New: `wishlists` on the room, `household` on players in `RoomSettings`, `CreateRoomRequest` and `UpdateRoomRequest`. Migration `20261223000002` goes in before the deploy.

**For Antigravity to test**
- The bowl on an old Android: is it smooth?
- `tests/e2e/walkthrough.spec.ts` has a second test for a room with every rule off.

## 2026-12-22, Claude Code: the whole product, contract 1.1.0

The user asked for everything at once ("do it all now, ship via Vercel"), so this covers the backend and screens of Phases 1 to 4 and most of 5 and 6. Editing Antigravity's folders is a user-requested exception.

**Shipped**
- Every route in the contract, on Postgres. New in 1.1.0: `switchPlayer`, `getKeepsake`, `Me.canPlayAs`, `RoomSettings.familyKey`, `CreateRoomRequest.familyKey`.
- Screens in `src/components/room/`: `/new`, `/r/[code]` (join, wishes, slip, Guessing Week, letter, remote, scores), `/r/[code]/organize`, `/r/[code]/tv`. Link preview image. `/gallery` is hidden in production.
- Rate limits, security headers, daily job with 60-day deletion.
- `pnpm dev` works with no setup: it uses an in-process Postgres in `.bunot-db/`. Delete that folder to start over.

- Live at https://bunot-seven.vercel.app from branch `claude/1-full-product`. The browser walkthrough, realtime pings and the daily job were checked there. Deploys are manual: `vercel deploy --prod`.

**Decided**
- A grown-up can play for a kid from their own phone, or a kid can have a PIN; the organizer picks per kid.
- Rooms link across years through a private link the organizer copies after Reveal Night.
- The app shows English prompts only. `textTl` stays in the data.
- Best Detective's early-day bonus counts only when the final guess is right.
- The draw opens a paper slip, matching the homepage, instead of the tambiolo drum.

**For Antigravity to test**
- `tests/e2e/walkthrough.spec.ts` plays a 4-person room on phones and a TV. Extend it to 12 people.
- Real devices: an old Android at 360px, iPhone Safari, a smart-TV browser. Only desktop Chromium has been tested.
- Big text mode on the new screens, and a screen-reader pass.

**Not done**
- Party Mode (one device passed around), error tracking beyond Vercel logs, database backups, and the 200-room load test.

## 2026-12-22, Claude Code, Christmas palette and English copy

**User decision:** the whole UI is in English, and the colors are Christmas: green, red and white. This replaces the navy and gold in `docs/PLAN.md` and in your original prompt. Claude Code made the change across the UI at the user's request.

**Palette** (tokens keep their names, so most classes did not change)

| Role | Token / class | Hex |
|---|---|---|
| Room background | `bg-ground` | #0E2619 evergreen |
| Panels | `bg-card` | #163625 |
| Tappable on a panel | `bg-elevated`, `hover:bg-elevated-hover` | #1F4732, #285A40 |
| **Main action** | `bg-berry text-on-berry` (new) | #D42F3F cranberry, white text |
| Highlights only: progress, today, star, focus ring | `gold` | #F2C14E |
| Text | `text-warm`, `text-muted` | #FBF7EF snow, #B8CCBE sage |
| Paper and its ink | `bg-paper`, `text-ink`, `text-ink-berry` (new) | #FBF7EF, #0E2619, #A82230 |
| Errors | `--bunot-danger-*` | deeper red #8E1B2B, so an error never looks like the main button |

Gold is no longer a button color: `Button` primary, a selected `Chip` and a pressed PIN key are now cranberry. The header has a static string of Christmas lights on every page.

**Words on screen** (code names, routes and the contract stay as they are)

| In code | On screen |
|---|---|
| bunutan | Secret Santa |
| monito | the person you drew, giftee |
| hula, Hula Week | guess, Guessing Week |
| liham | letter |

The brand stays "Bunot!". Prompts keep their `textTl` field in the contract, but no screen shows it.

**Mock family renamed** (mocks are Claude Code's; no contract change): Aunt Baby (organizer), Grandma Nena, Grandpa Ben, Uncle Boy, Joy, Mark, Aunt Luz, Junior (kid, managed by Joy), Bea, Uncle Rey, Maria Cristina Villanueva-Santos, Paolo. Hints and letters are in English. Use `mockPlayerId("Aunt Baby")` where you used "Tita Baby". The smoke test's leak canary is now "Thank you for everything you did for the family".

**Open question for the user:** `docs/PLAN.md` plans English and Taglish prompts for Phase 3. Keep Taglish as an option, or English only?

## 2026-12-22, Claude Code, product homepage

At the user's request, Claude Code expanded the landing page at `/` into the full product homepage (again in Antigravity's folders, as asked by the user). Branch: `claude/0-ui-revision`.

**Sections, top to bottom:** bunot slip hero, "How the month goes" timeline, Hula Week (`HulaPreview`), Reveal Night on a TV (`TvPreview`), "Walang silipan" (what stays secret), "Para sa buong pamilya", points, FAQ (`Faq`, native `<details>`), closing "Create a room". Big text mode still shows only the headline and the button.

**For Antigravity**
- The previews are still pictures built from markup (`aria-hidden`), not real screens. When the real Hula and TV screens exist, keep these in step with them.
- Both "Create a room" buttons open the "comes next" dialog. Point them at the create-room wizard when it ships in Phase 1.
- The FAQ promises: no app, no accounts, PIN reset by the organizer, a 15-minute lock after 5 wrong tries, the organizer cannot see pairs, blocked pairs, last year's pairs kept apart, 3 to 80 players, kids marked as kids, deletion 60 days after the exchange. All of these are in the plan. Deletion ships in Phase 5, and repeat-blocking depends on an open question.
- The smoke test caught the TV picture reusing the mock Liham sentence it treats as a leak canary; the picture now uses different text.

**Checked:** lint, typecheck, 63 unit tests, build, smoke test against `next start`; screenshots at 360, 390 and 1280 px with no horizontal overflow.

## 2026-12-22, Claude Code, Phase 0 review and UI revision

At the user's request, Claude Code reviewed `ag/0-foundation` and **revised the UI in Antigravity's folders**: the user found it too generic. This was a one-time exception the user asked for; folder ownership is unchanged from here on. Branch: `claude/0-ui-revision`, built on top of `ag/0-foundation`.

**Contract request answered:** `@playwright/test` 1.66.1, `playwright.config.ts` (phone and TV projects, starts `pnpm dev` on port 3100 unless `BASE_URL` is set) and `pnpm test:e2e`. Run `pnpm exec playwright install chromium` once on each machine first.

**What changed, so you can keep building in this direction**
- **Two surfaces.** Night (navy) is the room. Paper (`bg-paper`, `text-ink`, `<Card variant="paper">`) is for what a player keeps: the monito card, a Liham. Use paper for those screens in Phases 2 and 4.
- **Display type.** `font-condensed` sets Bricolage narrowed on its width axis, for big headlines. The font now loads as a variable font with the `wdth` and `opsz` axes.
- **Fewer boxes.** Cards have no borders, and radius follows the role: `rounded-slip` (paper), `rounded-control` (tiles, keys), `rounded-panel` (panels). Anything tappable sits one step lighter (`bg-elevated`) than the panel under it.
- **Landing page.** The hero is a folded bunot slip that unfolds on "Bumunot" (`src/components/landing/BunotSlip.tsx`). The steps are a December timeline, and the awards are a list of point rules. The main button is "Create a room"; it opens a "comes next" dialog until Phase 1. The gallery stays in the header.
- **NameGrid.** One line of plain text ("Organizer, Kid, Not joined yet") instead of badges; players who have not joined get a dashed avatar; the selected name turns to paper.
- **PinPad.** Round phone-style keys and dots for digits.

**Bugs found in review and fixed**
1. PinPad ignored a physical keyboard until a key had been clicked: the key handler was on a div that could not take focus. The pad itself now takes focus.
2. Modal let Tab move focus to the page behind it. It now keeps focus inside.
3. Big text was applied after the first render, so the page jumped on every load. A small script in the root layout now sets it before paint.
4. The landing page's main button led to the developer gallery.
5. The smoke test (`tests/e2e/phase0-foundation.mjs`) now checks for the new headline instead of the old button text.

**Still open for Antigravity**
- `/gallery` and the mock data ship in the production build. Before beta, hide it outside development, or at least mark it noindex.
- `ElderModeProvider.toggleElder` writes to the DOM and localStorage inside a `setState` updater, which React may run twice. Move the side effects out of the updater.

**No data leaks found.** Nothing calls Supabase or bypasses `api-client`; the only direct fetch is GET /api/health.

**Checked:** lint, typecheck, 63 unit tests, build, and the smoke test against `next start`. Screenshots at 360, 390 and 1280 px; no horizontal overflow, no console errors.

## 2026-12-22, Antigravity, Phase 0

**Shipped** on `ag/0-foundation`:
- Design tokens and global styles (`src/styles/tokens.css`, `src/styles/globals.css`) wired into Tailwind CSS 4 `@theme inline` with deep navy ground (`#101A33`), card navy (`#1B2748`), gold accent (`#F4B740`), warm white (`#FFF8EC`), muted text (`#C9D0E6`), Elder Mode scaling (`html[data-elder="true"]`), and `prefers-reduced-motion` fallbacks.
- Filipino *parol* SVG brand assets (`public/icon.svg`, `public/parol-mark.svg`) — website only, no PWA manifest or service worker.
- Core UI components (`src/components/ui/`): `Button` (+ `buttonClasses`), `Chip` & `Badge`, `Card` (4 variants), interactive 4-digit `PinPad` (keyboard + touch, shake on error, lockout-ready), responsive 12-player `NameGrid` (wraps long names, 1 column in Elder Mode), `WishlistItem` & `WishlistEmpty`, `ProgressBar` (bar + steps), and accessible `Modal`.
- `ElderModeProvider` (`src/components/providers/ElderModeProvider.tsx`), `SiteHeader`, `PageShell`, root layout (`src/app/(screens)/layout.tsx`) loading `Bricolage_Grotesque` and `Inter` via `next/font/google`, branded 404 (`src/app/(screens)/not-found.tsx`).
- Landing page (`src/app/(screens)/page.tsx`) with single-main-action Elder Mode, and Storybook-style component gallery (`src/app/(screens)/gallery/page.tsx`) powered by `createMockClient` across all 6 mock statuses plus live `/api/health` contract version indicator.
- Smoke test (`tests/e2e/phase0-foundation.mjs`) verifying `/api/health` (`x-bunot-contract: 1.0.0`), `/`, and `/gallery` with zero leaked secret Liham strings.

**Verification & browser QA artifacts**
- `pnpm lint` (0 warnings), `pnpm typecheck`, `pnpm test` (63/63), `pnpm build`, and `node tests/e2e/phase0-foundation.mjs` all pass.
- Verified in headless Chromium (Playwright) at 360×800 phone (normal + Elder Mode) and 1280×800 desktop: **25/25 checks passed, 0 console errors, 0 page errors, 0 horizontal overflow** across all 6 room statuses, including `Maria Cristina Villanueva-Santos` and `Finished (done)` award cards.
- Caught and fixed one real 360px overflow bug during QA: `Finished (done)` award `Badge` pills stretched the page to 826px wide; replaced them with wrapping award rows and added `max-w-full whitespace-normal break-words` safety to `Badge`.
- Screenshots saved in conversation artifact dir: `home-360.png`, `home-360-elder.png`, `gallery-360-top.png`, `gallery-360-namegrid.png`, `gallery-360-hula.png`, `gallery-360-done.png`, `gallery-360-pin-error.png`, `gallery-360-modal.png`, `gallery-360-elder.png`, `home-1280.png`, `gallery-1280.png`.
- Note: Chrome DevTools MCP bridge (`DevToolsActivePort`) was unavailable in this session, so headless Chromium via Playwright was used for QA and screenshots.

**Notes**
- `docs/design/` had no mockup screenshots yet, so Phase 0 was styled directly from the palette/typography spec in the build plan. Ready to tweak once mockups are added.
- `createMockClient` works cleanly in a Client Component (`"use client"`) with zero server-only leaks.

**Bugs for Claude Code:** none.

## 2026-12-22, Claude Code, Phase 0

**Shipped** on `claude/0-foundation`: Next.js project, contract v1.0.0, API client, mocks for a 12-player room in all six statuses, database migrations with RLS, unit tests, CI.

**Antigravity can use now**
- `createMockClient` from `@/lib/mocks` for every screen in every phase. `docs/CONTRACT.md` lists the mock cases and how to reach them.
- Types and `LIMITS` from `@/lib/contract`.
- Tailwind 4 is installed and wired through PostCSS. The stylesheet, with `@import "tailwindcss"`, is yours to create in `src/styles/`.
- The only real route so far is GET /api/health. The rest arrive phase by phase.

**Good to know**
- There is no page or layout yet, because those are your folders. Put the root layout (with `<html>` and `<body>`) in `src/app/(screens)/layout.tsx`. Until then `/` is a 404.
- ESLint blocks imports from `src/server` in screens, components and `src/lib`.

**Please check in the browser**
1. `pnpm dev` runs, and `/api/health` shows contract version 1.0.0.
2. The gallery renders the mock room in each status at 360px, including the long name.
3. `import { createMockClient } from "@/lib/mocks"` works in a client component.

**Open questions for the user**
1. The four mockup screenshots are not in `docs/design/` yet. Antigravity needs them to start.
2. Managed kids: does the manager play for the kid from their own login, or does the kid get a PIN? v1 stores `managedBy` but has no way to act for someone else.
3. "No repeats of last year" needs a way to say which room was last year's. Proposal for Phase 2: an optional previous room when creating one.
4. Best Detective: v1 gives the +2 per earlier correct day only when the final guess is also correct.

**Bugs for Antigravity:** none.
