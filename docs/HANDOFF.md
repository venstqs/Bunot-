# Handoff log

Newest entry on top. Contract requests stay in their section until Claude Code answers them.

## Contract requests

None open.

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
