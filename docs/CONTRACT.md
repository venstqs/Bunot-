# Bunot! contract v2.1.0

The source of truth is `src/lib/contract.ts`; this page explains it. Only Claude Code edits either one. To ask for a change, add it under "Contract requests" in `HANDOFF.md`.

## Calling the API

```ts
import { api, ApiRequestError } from "@/lib/api-client"; // real API
import { createMockClient, mockPlayerId, mockRoom } from "@/lib/mocks"; // same methods, no backend

const client = createMockClient({ status: "reveal", as: mockPlayerId("Aunt Baby") });
const state = await client.getReveal(mockRoom.code);
```

- Success is `{ ok: true, data }`; failure is `{ ok: false, error: { code, message, ... } }`. The client unwraps the first and throws `ApiRequestError` for the second.
- Objects are strict in both directions: an unknown field is an error.
- Every reply carries the header `x-bunot-contract` with the version.
- The session is an httpOnly cookie, so screens never handle it.

## Routes

"Room" means any logged-in player of that room. Status is the room status in which the call works; otherwise it fails with `wrong_status`.

| Client method | Route | Who | Status |
|---|---|---|---|
| `createRoom` | POST /api/rooms | Anyone | |
| `getRoom` | GET /api/rooms/[code] | Anyone | any |
| `login` | POST /api/rooms/[code]/login | Anyone | any |
| `logout` † | POST /api/logout | Anyone | |
| `getSettings` † | GET /api/rooms/[code]/settings | Organizer | any |
| `updateRoom` | PATCH /api/rooms/[code] | Organizer | setup, joining (`name`, `resetPinPlayerIds` and `myPin`: any) |
| `lockRoom` | POST /api/rooms/[code]/lock | Organizer | joining |
| `getMe` | GET /api/me | Player | any |
| `switchPlayer` | POST /api/me/switch | Player, for kids they look after | any |
| `putWishlist` | PUT /api/me/wishlist | Player | setup, joining, drawn, hula |
| `revealMonito` | POST /api/me/reveal | Player | drawn and later |
| `getHula` | GET /api/me/hula | Player | hula |
| `sendHint` | POST /api/me/hint | Player | hula, once per day |
| `setGuess` | POST /api/me/guess | Player | hula, once per day |
| `putLiham` | PUT /api/me/liham | Player | drawn, hula |
| `getKeepsake` | GET /api/me/keepsake | Player | done |
| `listHints` † | GET /api/rooms/[code]/hints | Organizer | any |
| `hideHint` † | PATCH /api/rooms/[code]/hints/[hintId] | Organizer | any |
| `getReveal` | GET /api/rooms/[code]/reveal | Room | any |
| `nextReveal` | POST /api/rooms/[code]/reveal/next | Organizer | hula (starts the night), reveal |
| `getLeaderboard` | GET /api/rooms/[code]/leaderboard | Room | reveal, done |
| none | GET /api/cron/hula | Vercel Cron | |
| none | GET /api/health † | Anyone | |

† Not in the route table in `PLAN.md`; added because the planned screens need it, or for monitoring.

## Behavior worth knowing

- **Status order:** setup → joining (`updateRoom({ status: "joining" })`) → drawn (`lockRoom`) → hula (daily job) → reveal (first `nextReveal`) → done (after the last Liham).
- **Login:** the first login for a name sets the PIN; later ones check it. `hasJoined` tells you which one to show. After an organizer reset, `hasJoined` is false again.
- **Kids:** set `managedBy` on a kid and that grown-up plays for them. Nobody can log in as such a kid; the grown-up logs in as themselves and calls `switchPlayer`. `Me.canPlayAs` lists who they may switch to. A kid with `managedBy: null` has their own PIN.
- **PIN reset:** signs that player out everywhere. The organizer cannot reset their own, since clearing it would let anyone with the link become the organizer.
- **The organizer's own PIN:** `updateRoom({ myPin })` replaces it. It needs no old PIN, only a phone that is still logged in; it lifts a lock, keeps that phone in, signs their other ones out and counts toward the login limit. Without such a phone, nobody can get them back in.
- **Optional rules:** `budgetPhp: null` means no budget. `wishlists: false` turns wishlists off: `putWishlist` answers `forbidden` and a Santa gets an empty list. `hulaDays: 0` skips hints, guesses and scores: the room goes from `drawn` straight to `reveal`, and `finalGuess` is always null. New rooms default to no budget, wishlists on, 5 days.
- **Households:** players with the same `household` number (1 to 40, null for none) never draw each other. Only `RoomSettings` shows it, so only the organizer sees it. A household of more than half the room answers `draw_impossible` and names the household.
- **Next year:** `RoomSettings.familyKey` goes into `CreateRoomRequest.familyKey` to keep last year's pairs apart. Names must match. If that leaves no valid draw, repeats are allowed; blocked pairs never are.
- **Hula dates:** the week is the `hulaDays` days before the exchange, in the room's timezone. The last day stays open until Reveal Night starts. A late draw shortens `hulaDays`, so the week starts that day.
- **Hula day changes:** every read of a room brings its day up to date, so the daily job is a backup.
- **Reveal remote:** send the position on screen as `from` (`null` to start). If someone already advanced, you get `stale`: refetch and carry on.
- **Reveal cards:** a `guess` card has no Santa field, and a `santa` card has no Liham field. `finalGuess` and `liham` can be null. The reveal order is never sent, because it is the gift chain.
- **Final guess:** the last guess a player made, even if they skipped the last day.
- **Leaderboard:** counts only cards already shown, so it cannot spoil later ones. `awards` is null until the end, and ties share an award.
- **Hidden hints:** the receiver still sees the day, marked `hidden`, without the text.
- **Dates:** `exchangeDate` is a calendar date in the room's timezone. Do not pass it through `new Date()` and print it, or it can shift by a day.

## Errors

| Code | HTTP | Extra fields |
|---|---|---|
| `bad_request` | 400 | |
| `unauthorized` | 401 | |
| `wrong_pin` | 401 | `attemptsLeft` |
| `forbidden` | 403 | |
| `not_found` | 404 | |
| `wrong_status`, `already_done`, `stale` | 409 | |
| `draw_impossible` | 422 | `playerIds`, when specific players cause it |
| `pin_locked` | 423 | `lockedUntil` |
| `rate_limited` | 429 | |
| `internal` | 500, or 0 when offline | |

## Realtime

Channel `room:{code}` (`roomChannel(code)`) carries only `{ type: "room-updated" }` or `{ type: "reveal-step" }`. On a ping, refetch through the API.

## Data model

Tables are in `supabase/migrations/`. All 12 have RLS on with no policies, and anon has no privileges, so only the server's service role can read them.

Differences from the table in `PLAN.md`:

- `rate_limits` counts requests under a keyed hash of the caller's address.
- The server connects to Postgres directly (`POSTGRES_URL`) instead of through the service-role REST API, so the draw, PIN lockout and reveal run in transactions.
- `rooms.hula_day` is the open day, 0 before Hula Week. `rooms.group_key` links one family's rooms across years.
- `reveal_state` uses `player_order` and `position`, since `order` and `index` are SQL keywords. `player_order` is server-only; the plan had it readable by the room.
- `past_pairs` stores `giver_key` and `receiver_key`, keyed hashes of names. Player ids change every year, so they could never match, and plain names would outlive the 60-day deletion.

## Mocks

`createMockClient({ status, as, day, revealAt, delayMs })` gives the Dela Cruz room: 12 players, code `PASKX`, every PIN `1234`. It remembers what you do until you create a new client.

| To see | Use |
|---|---|
| Each status | `status: "setup" \| "joining" \| "drawn" \| "hula" \| "reveal" \| "done"` |
| Visitor who is not logged in | `as: null` |
| Organizer | `as: mockPlayerId("Aunt Baby")` |
| Names not joined yet | `status: "joining"` (8 of 12 joined) |
| Hidden hint | the default player, Mark, in `hula` |
| Kid with a manager | Junior, managed by Joy |
| Long name | Maria Cristina Villanueva-Santos |
| Monito with an empty wishlist | `as: mockPlayerId("Joy")` |
| Card with no final guess | `status: "reveal", revealAt: { index: 1, step: "guess" }` |
| Card with no Liham | `status: "reveal", revealAt: { index: 0, step: "liham" }` |
| Loading state | `delayMs: 1500` |

The mock draw is not random; `src/server/draw.ts` is.
