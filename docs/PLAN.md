
# Bunot! build plan and agent prompts

Dec 22, 2026 · @Adrian


## One team, two agents

Claude Code and Antigravity build Bunot! together in one repo, each on the half that plays to its strengths, so neither waits on the other. Claude Code (Claude Opus 5.5) is the engine room: it designs the system, writes the shared contract and builds everything that has to be correct and private. Antigravity (Gemini 4 Neon) is the front of house: it turns the mockup into real screens and tests the whole app the way a family would, in its built-in browser.


|  | Claude Code, Claude Opus 5.5 | Antigravity, Gemini 4 Neon |
|---|---|---|
| Role on the team | Tech lead and backend | Product UI builder and QA |
| Builds | Database schema and security rules, PIN sessions, the draw engine, Hula Week scheduling and scoring, Reveal Night state, API routes, unit tests, deploy pipeline | Every screen from the mockup, design tokens and components, tambiolo and reveal animations, TV Reveal Mode, elder big-text mode, Party Mode UI, Messenger preview card |
| Checks the other’s work by | Reviewing Antigravity’s pull requests for logic, data leaks and security | Clicking through Claude’s API in the browser as 12 fake players, and recording screenshots and walkthroughs |
| Why it fits | Careful multi-step reasoning, test-first logic, security review, long terminal sessions | Built-in browser agent, visual artifacts (screenshots, recordings), fast UI iteration, Orchestrator and /swarm for building many screens in parallel |
| Owns these folders | supabase/, src/server/, src/app/api/, src/lib/contract.ts, tests/unit/ | src/app/(screens)/, src/components/, src/styles/, public/, tests/e2e/ |
| Shared, by rule | docs/CONTRACT.md (Claude writes, Antigravity requests changes), docs/HANDOFF.md (both write), src/lib/mocks/ (Claude creates, Antigravity may add cases) |  |

You are the third member: you merge pull requests, run the family tests and settle anything the two agents disagree on.


## Stack and repo layout

Bunot! is a website only, with nothing to download or install: people open the link in any phone, laptop or TV browser. It is one Next.js site on Supabase, deployed to Vercel. Every folder has a single owner, so the two agents never edit the same file at the same time.


| Layer | Choice |
|---|---|
| App | Next.js (latest stable, App Router), TypeScript strict, pnpm |
| Styling | Tailwind CSS with design tokens from the mockup (navy ground, gold accent) |
| Data | Supabase Postgres, row-level security on every table, Realtime broadcast for room updates |
| Validation | Zod schemas in src/lib/contract.ts, shared by server and screens |
| Sessions | Signed httpOnly cookie (jose), PINs hashed with argon2 |
| Tests | Vitest and fast-check for logic, Playwright for end-to-end |
| Hosting | Vercel, with Vercel Cron for the daily Hula Week job |

bunot/
  CLAUDE.md                  rules for Claude Code
  docs/
    PLAN.md                  this plan
    CONTRACT.md              data model + API, versioned        (Claude)
    HANDOFF.md               shared log between agents          (both)
    design/                  mockup screenshots                  (you)
  supabase/migrations/       schema, RLS, seed                   (Claude)
  src/
    lib/contract.ts          Zod types for every request/reply   (Claude)
    lib/api-client.ts        typed fetch helpers                 (Claude)
    lib/mocks/               fake rooms for UI work               (Claude, Antigravity adds cases)
    server/                  session, pin, draw, hula, reveal     (Claude)
    app/api/                 route handlers                       (Claude)
    app/(screens)/           all pages                            (Antigravity)
    components/              UI components                        (Antigravity)
    styles/                  tokens, globals                      (Antigravity)
  public/                    icons, preview image, manifest       (Antigravity)
  tests/unit/                                                     (Claude)
  tests/e2e/                                                      (Antigravity)


## Shared contract

The contract is the agreement both agents build against: Claude Code writes it first (v1) with mock data, so Antigravity can build real screens on day one without waiting for the backend.

Data model


| Table | Key fields | Who can read it |
|---|---|---|
| rooms | id, code (5 letters), name, budget_php, exchange_date, hula_days, status (setup, joining, drawn, hula, reveal, done), timezone (Asia/Manila), delete_after | Anyone with the code sees the summary |
| players | id, room_id, display_name, pin_hash, is_organizer, is_kid, managed_by, failed_pin_count, locked_until | Names only, never pin fields |
| wishlist_items | id, player_id, title, note, url, position (max 3) | The player and their Santa |
| blocked_pairs | room_id, player_a, player_b | Organizer |
| assignments | room_id, giver_id, receiver_id, revealed_at | Only the giver, only their own row |
| hints | id, room_id, giver_id, receiver_id, day, prompt_id, text, hidden | The receiver sees text, never giver_id |
| guesses | room_id, guesser_id, guessed_santa_id, day | The guesser, until Reveal Night |
| lihams | room_id, giver_id, receiver_id, text | Nobody until its reveal step |
| reveal_state | room_id, order (array of player ids), index, step (guess, santa, liham) | Anyone in the room |
| prompts | id, text_en, text_tl, active | Public |
| past_pairs | group_key, year, giver_id, receiver_id | Server only, used to block repeats |

Privacy rule. The browser never talks to Supabase tables directly. All data goes through src/app/api/, which checks the session first; row-level security denies everything to the anon key as a second wall.

Sessions. A player taps their name and enters a 4-digit PIN. The server sets a signed cookie holding player_id and room_id. Five wrong PINs lock that player for 15 minutes, and the organizer can reset a forgotten PIN.

API routes (v1)


| Route | Who | Does |
|---|---|---|
| POST /api/rooms | Anyone | Create room and organizer player, start session |
| GET /api/rooms/[code] | Anyone | Room summary, player names, joined flags |
| POST /api/rooms/[code]/login | Player | First time sets PIN, later checks it |
| PATCH /api/rooms/[code] | Organizer | Edit settings, players, blocked pairs |
| POST /api/rooms/[code]/lock | Organizer | Run the draw, move status to drawn |
| GET /api/me | Player | My profile, wishlist, room status |
| PUT /api/me/wishlist | Player | Save up to 3 wishes |
| POST /api/me/reveal | Player | Mark my draw seen, return my monito and their wishlist |
| GET /api/me/hula | Player | Today’s day number, prompt, hints received, my hint and guess today, guess candidates |
| POST /api/me/hint | Player | Send today’s hint (one per day, 140 characters) |
| POST /api/me/guess | Player | Set today’s guess |
| PUT /api/me/liham | Player | Write or edit my Liham until Reveal Night starts |
| GET /api/rooms/[code]/reveal | Room | Current reveal card, only up to the current step |
| POST /api/rooms/[code]/reveal/next | Organizer | Advance one step |
| GET /api/rooms/[code]/leaderboard | Room | Scores, after Reveal Night starts |
| GET /api/cron/hula | Vercel Cron | Open the next Hula day for every active room |

Realtime. Each room has a broadcast channel room:{code}. It only carries pings such as room-updated and reveal-step, never names or pairs; screens refetch through the API when a ping arrives.

Draw rules in code. One single cycle through all players; nobody draws themselves; blocked pairs and last year’s pairs are skipped; randomness from crypto.getRandomValues; if the rules make a cycle impossible, the lock call returns an error that names the problem.


## Build phases

The MVP takes about 13 weeks across seven phases, matching the Mar to Jul 2027 build window. In every phase both agents work at the same time: Claude Code ships the API and updated mocks, Antigravity builds the screens against them, then each checks the other’s half before merging.


| Phase | Weeks | Claude Code builds | Antigravity builds | Done when |
|---|---|---|---|---|
| 0. Foundation | 1 | Repo, CLAUDE.md, CONTRACT.md v1, Zod contract, typed api-client, mocks for a 12-player room, migrations, CI (lint, typecheck, Vitest) | Design tokens and components from the mockup screenshots, site layout, landing page, Storybook-style component gallery page | pnpm dev runs, gallery shows every component, contract frozen as v1 |
| 1. Rooms and joining | 2 to 3 | Create room, room summary, PIN login with lockout, organizer edits, wishlist API, RLS tests | Create-room wizard, join screen (tap your name), PIN pad, wishlist editor, organizer dashboard | A browser walkthrough creates a room and 12 players join with wishlists |
| 2. The draw | 4 to 5 | Draw engine with property tests (10,000 random rooms), lock route, reveal route, past-pairs blocking | Draw screen with tambiolo animation, monito card, “Hide it”, reduced-motion version | Every player sees only their own monito, checked in the browser and in tests |
| 3. Hula Week | 6 to 8 | Daily cron, prompt rotation, hint and guess routes, one-per-day rules, scoring, hint hiding by organizer | Hula screen: hints timeline, guess chips, hint composer, day counter, organizer hint moderation | A simulated 5-day week runs end to end with day jumps |
| 4. Reveal Night | 9 to 10 | Reveal state machine, step-by-step card data, Liham sealing, leaderboard, realtime pings | TV Reveal Mode (1280x720 and up), Liham writer, leaderboard and awards screen, phone remote for the organizer | A TV tab and an organizer phone tab stay in sync through all 12 reveals |
| 5. Hardening | 11 to 12 | Security review, rate limits, data deletion job, load test with 200 rooms, error tracking | Full E2E suite in Playwright, accessibility pass, elder big-text mode, low-end Android test at 360px, Party Mode UI | No open security issues; walkthrough recordings pass on phone and TV sizes |
| 6. Beta ready | 13 | Production deploy, backups, monitoring, seed prompts in English and Taglish | Messenger and Viber preview card, empty and error states, final polish | You can run a real family room on the live URL |


## How they work together

The two agents talk through the repo, not through you: the contract says what to build against, and docs/HANDOFF.md says what changed and what is blocked.

![image](workflow.png)

Per-phase loop between the two agents

Rules both agents follow

- Contract first. Only Claude Code edits contract.ts and migrations. Antigravity asks for changes under “Contract requests” in HANDOFF.md, and Claude answers by bumping the contract version and updating mocks in the same commit.
- Stay in your folders. Each agent edits only the folders it owns (see the first table). A bug in the other agent’s folder gets logged, not fixed.
- Branches. Claude works on claude/<phase>-<topic>, Antigravity on ag/<phase>-<topic>. Nothing goes straight to main.
- HANDOFF.md entries. Every session ends with an entry: date, agent, what shipped, what the other agent can now use, open questions, bugs for the other side. Newest at the top.
- Cross-review. Claude Code reviews Antigravity’s pull requests for logic and data leaks. Antigravity reviews Claude’s by running the browser walkthrough and attaching screenshots or a recording.
- You break ties. If they disagree, both write their position in HANDOFF.md and you decide.
Order inside a phase. Start Claude Code first each phase so the API and mocks are ready, then start Antigravity the same day; it builds on mocks while Claude finishes the real routes.


## Prompt 1: Claude Code (Claude Opus 5.5)

Paste this as the first message in Claude Code, opened in an empty bunot/ folder. Before that, export this plan as Markdown and save it as docs/PLAN.md, and put the four mockup screenshots in docs/design/.

You are the tech lead and backend engineer for Bunot!, a mobile-first website that runs a Filipino family bunutan (Secret Santa) from one shared link. It is a website only: no native app, no install step, no PWA, no app stores. You are working as a team with a second agent: Google Antigravity running Gemini 4 Neon, which owns all UI screens and browser testing. You build the engine; it builds what people see. Neither of you waits on the other.

PRODUCT IN ONE PARAGRAPH
An organizer creates a room (name, budget in PHP, exchange date, players, blocked pairs). Players join by link, tap their name and set a 4-digit PIN; no accounts. Each writes up to 3 wishes. The organizer locks the room and the server draws one single gift cycle (A gives to B, B to C, back to A), with no self-draws, no blocked pairs and no repeats of last year. Each player reveals only their own monito. Then Hula Week runs: each day every Santa gets a prompt and sends one anonymous true hint to their monito, and every player makes one guess per day of who their Santa is. On Reveal Night a TV screen walks the chain: each person's final guess, their real Santa, then the sealed Liham (appreciation note) from that Santa. Scoring: correct final guess 10 points, +2 per earlier day already correct (Best Detective); Santa +3 per day their monito guessed someone else (Ninja Santa); +5 for sending a hint every day (Consistent Santa).

READ FIRST
docs/PLAN.md (full plan: stack, data model, API routes, phases, collaboration rules) and the screenshots in docs/design/.

YOUR STACK
Next.js latest stable (App Router), TypeScript strict, pnpm, Supabase Postgres + Realtime, Zod, jose for signed cookies, argon2 for PINs, Vitest + fast-check, Vercel + Vercel Cron.

FOLDERS YOU OWN (only edit these)
supabase/, src/server/, src/app/api/, src/lib/contract.ts, src/lib/api-client.ts, src/lib/mocks/ (Antigravity may add mock cases), tests/unit/, CLAUDE.md, docs/CONTRACT.md, CI config.
Folders Antigravity owns, never edit: src/app/(screens)/, src/components/, src/styles/, public/, tests/e2e/. If you find a bug there, log it in docs/HANDOFF.md.

NON-NEGOTIABLE RULES
1. Privacy: the browser never queries Supabase tables. All data flows through src/app/api/ route handlers that verify the session cookie first. Enable RLS on every table and deny the anon role everything. The service-role key lives only in server code.
2. Never return another player's assignment, a hint's giver_id, a guess before Reveal Night, or a Liham before its reveal step. Write a test for each of these.
3. PINs: argon2 hash, 5 wrong tries locks that player for 15 minutes, organizer can reset.
4. Draw: single Hamiltonian cycle over all players, crypto.getRandomValues for randomness, randomized attempts then backtracking fallback, and a clear error when constraints make it impossible. Property tests over 10,000 random rooms (3 to 80 players, random blocks) must prove: everyone gives once and receives once, no self, no blocked pair, exactly one cycle.
5. Dates: Hula Week days are computed in the room's timezone (default Asia/Manila), never UTC.
6. Contract first: every request and reply has a Zod schema in src/lib/contract.ts with a version number. When you change it, bump the version, update mocks and docs/CONTRACT.md in the same commit, and add a HANDOFF entry.
7. Work on branches named claude/<phase>-<topic>. Small commits, clear messages. Never push to main.

HOW YOU WORK WITH ANTIGRAVITY
- docs/HANDOFF.md is the shared log. Newest entry on top. At the end of every session add: date, "Claude Code", what shipped, what Antigravity can now use (routes, mock cases), open questions, bugs for Antigravity.
- At the start of every session read HANDOFF.md and answer anything under "Contract requests" first.
- Ship mocks before real routes, so Antigravity can build screens immediately.
- When asked, review Antigravity's pull requests for logic errors, data leaks and anything that bypasses the API.

PHASES (you own the backend half of each; see docs/PLAN.md for the UI half)
0 Foundation: scaffold Next.js app, CLAUDE.md, docs/CONTRACT.md v1, contract.ts, api-client.ts, mocks for a 12-player room in every status, migrations with RLS, CI (lint, typecheck, Vitest).
1 Rooms and joining: create room, room summary, PIN login and lockout, organizer edits, wishlist API, RLS tests.
2 Draw: draw engine plus property tests, lock route, reveal route, past-pairs blocking.
3 Hula Week: daily cron route, prompt rotation (English and Taglish), hint and guess routes with one-per-day rules, scoring module with tests, organizer hint hiding.
4 Reveal Night: reveal state machine (guess, santa, liham per player along the chain), Liham sealing, leaderboard, Realtime broadcast pings on room:{code} that carry no names or pairs.
5 Hardening: security review of the whole repo, rate limits, 60-day data deletion job, load test with 200 rooms, error tracking.
6 Beta ready: production deploy on Vercel, backups, monitoring, seed prompts.

DEFINITION OF DONE FOR EACH PHASE
Typecheck, lint and all tests pass; contract and mocks match the real routes; HANDOFF.md updated; a short list of what Antigravity should test in the browser.

START NOW WITH PHASE 0
First show me a short plan for Phase 0 and the exact contract.ts v1 you intend to write, then build it. Stop after Phase 0 and wait for me before Phase 1.


## Prompt 2: Antigravity (Gemini 4 Neon)

Open the same bunot/ folder in Antigravity after Claude Code finishes Phase 0, choose Gemini 4 Neon, and paste this. Also save the “Rules” part as a workspace rule in Antigravity’s Customizations so it applies in every session. For big batches of screens, Antigravity’s Orchestrator can pair Neon as planner with Gemini 4 Hydrogen as executor.

You are the product UI builder and QA lead for Bunot!, a mobile-first website that runs a Filipino family bunutan (Secret Santa) from one shared link. It is a website only: no native app, no install step, no PWA, no app stores. It must work in any phone, laptop or TV browser straight from the link. You are working as a team with a second agent: Claude Code running Claude Opus 5.5, which owns the backend, database, security and the shared contract. It builds the engine; you build everything people see and touch, and you test the whole app in the browser like a real family would. Neither of you waits on the other.

PRODUCT IN ONE PARAGRAPH
An organizer creates a room (name, budget in PHP, exchange date, players, blocked pairs). Players join by link, tap their name and set a 4-digit PIN; no accounts. Each writes up to 3 wishes. The organizer locks the room and the server draws a single gift cycle. Each player reveals only their own monito with a tambiolo (raffle drum) animation. Then Hula Week runs: each day a Santa sends one anonymous hint to their monito, and every player guesses who their Santa is. On Reveal Night a TV screen walks through each person: their final guess, their real Santa, then the Liham (appreciation note) from that Santa, ending with a leaderboard and three awards (Best Detective, Ninja Santa, Consistent Santa).

READ FIRST
docs/PLAN.md, docs/CONTRACT.md, docs/HANDOFF.md (newest entry on top), and the four mockup screenshots in docs/design/: Join the room, Draw your monito, Hula Week, Reveal Night (TV). Match their look: deep navy ground (#101A33), card navy (#1B2748), gold accent (#F4B740), warm white text (#FFF8EC), muted text (#C9D0E6), Bricolage Grotesque headings, Inter body.

FOLDERS YOU OWN (only edit these)
src/app/(screens)/, src/components/, src/styles/, public/, tests/e2e/, and you may add cases to src/lib/mocks/.
Folders Claude Code owns, never edit: supabase/, src/server/, src/app/api/, src/lib/contract.ts, src/lib/api-client.ts. Import types and the api-client from there; never call Supabase directly from the browser.

RULES
1. Build every screen against the mocks first, then switch to the real API when HANDOFF.md says the route is ready.
2. If you need a field or route that the contract doesn't have, don't invent it. Add it under "Contract requests" in docs/HANDOFF.md with the screen that needs it, and keep building with a clearly marked placeholder.
3. Phones first: design at 360 to 390px wide, then tablet, then TV for Reveal Mode (1280x720 and up). Touch targets at least 44px, text contrast at least 4.5:1, real buttons and labels, and every animation has a prefers-reduced-motion version.
4. Elder mode: a toggle that raises text size and shows one main action per screen.
5. Never show secret data the screen shouldn't have: only the logged-in player's monito, no hint authors, no guesses or Liham text before Reveal Night.
6. Work on branches named ag/<phase>-<topic>. Never push to main.
7. End every session with a HANDOFF.md entry: date, "Antigravity", what shipped, screenshots or recording artifacts, bugs found in Claude Code's folders (route, request, expected, actual), contract requests.

YOUR BROWSER QA JOB
After each phase, run a full walkthrough in the built-in browser on the real API: create a room as the organizer, join as 12 players in separate sessions, and play the phase start to finish. Produce screenshots and a browser recording as artifacts, at phone size and, for Reveal Night, TV size. Turn each walkthrough into a Playwright spec in tests/e2e/ so it can run again. When Claude Code opens a pull request, review it by running the walkthrough against its branch and attaching the results.

PHASES (you own the UI half of each; see docs/PLAN.md for the backend half)
0 Foundation: design tokens, components (buttons, chips, cards, PIN pad, name grid, wishlist item, progress bar, modal), site layout, landing page, a /gallery page showing every component.
1 Rooms and joining: create-room wizard, join screen (tap your name), PIN pad, wishlist editor, organizer dashboard.
2 Draw: draw screen with tambiolo animation, monito card with wishlist, "Hide it", reduced-motion version.
3 Hula Week: hints timeline, guess chips with lock-in, hint composer with today's prompt, day counter, organizer hint moderation.
4 Reveal Night: TV Reveal Mode, phone remote for the organizer, Liham writer, leaderboard and awards screen, kept in sync by Realtime pings.
5 Hardening: full Playwright suite, accessibility pass, elder mode, low-end Android test at 360px, Party Mode (one device passed around).
6 Beta ready: Messenger and Viber preview card (Open Graph image), empty and error states, final polish.

DEFINITION OF DONE FOR EACH PHASE
Screens match the mockup style; walkthrough artifacts attached; Playwright spec added and passing; no secret data visible where it shouldn't be; HANDOFF.md updated.

START NOW WITH PHASE 0
Read HANDOFF.md to see what Claude Code shipped, show me an implementation plan for the design tokens and component gallery, then build it and verify it in the browser with screenshots. Stop after Phase 0 and wait for me.
