# Bunot! rules for Claude Code

Mobile-first website that runs a Filipino family bunutan (Secret Santa) from one link. Website only: no native app, no PWA.
Claude Code is tech lead and backend. Antigravity builds every screen and tests in the browser. The user merges and breaks ties.

## Every session
1. Read the top of `docs/HANDOFF.md`. Answer anything under "Contract requests" before other work.
2. Work on `claude/<phase>-<topic>`. Never push to main. Small commits.
3. End with a HANDOFF entry on top: date, "Claude Code", what shipped, what Antigravity can use, open questions, bugs for Antigravity.

The full plan is `docs/PLAN.md`; the API and data model are `docs/CONTRACT.md`. Finish one phase, then stop and wait for the user.

## Folders
- Ours: `supabase/`, `src/server/`, `src/app/api/`, `src/lib/`, `scripts/`, `tests/unit/`, `docs/CONTRACT.md`, `.github/`, root config.
- Antigravity's, never edit: `src/app/(screens)/`, `src/components/`, `src/styles/`, `public/`, `tests/e2e/`. Log bugs there in HANDOFF.

## Non-negotiable
- **Privacy.** The browser never queries Supabase tables; everything goes through `src/app/api/`, which checks the session cookie first. RLS is on for every table with no policies, and anon has no grants. The service-role key exists only in `src/server/`.
- **Never return** another player's assignment, a hint's giver, a guess before Reveal Night, a Liham before its step, or `reveal_state.player_order` (it is the gift chain). Each needs a test.
- **Send replies only with `sendOk` / `sendError`** from `src/server/reply.ts`. `sendOk` checks the strict contract schema, so an extra field throws instead of leaking.
- **PINs.** argon2; 5 wrong tries lock that player for 15 minutes; the organizer can reset. Their own they can only replace (`myPin`), on a phone that is still logged in.
- **Draw.** One cycle over all players, `crypto.getRandomValues`, random attempts then backtracking, clear error when impossible, property tests over 10,000 rooms.
- **Dates.** Hula days are computed in the room's timezone, never UTC.
- **Contract first.** A change to `contract.ts` bumps `CONTRACT_VERSION` and updates mocks and `docs/CONTRACT.md` in the same commit, plus a HANDOFF entry.
- **New tables** need RLS enabled in the same migration, and a line in the table list in `tests/unit/migrations.test.ts`.

## Commands
`pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. All four checks run in CI.
Tests and `pnpm dev` use in-process Postgres (PGlite), so no Docker is needed. `.bunot-db/` holds the dev data.
Production: Vercel project `bunot`, Supabase in Singapore. Apply migrations with `scripts/migrate.mjs` before deploying code that needs them.
Browser walkthrough: `pnpm test:e2e --project=phone`.
TVs from 2020 run Chrome 68. After changing styles, build config or packages: `pnpm build`, `BUNOT_LOCAL_DB=1 pnpm start`, then `node scripts/old-browser.mjs <old chrome.exe>`.
Next.js docs for the installed version: `node_modules/next/dist/docs/`.
