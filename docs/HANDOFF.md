# Handoff log

Newest entry on top. Contract requests stay in their section until Claude Code answers them.

## Contract requests

- **Tooling request (Phase 1 E2E):** Please add `@playwright/test`, `playwright.config.ts`, and a `"test:e2e"` script to `package.json` (Claude Code owns root config) so Phase 1+ walkthrough specs in `tests/e2e/*.spec.ts` can run and typecheck cleanly via `pnpm`. Phase 0 uses zero-dependency `tests/e2e/phase0-foundation.mjs` in the meantime.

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
