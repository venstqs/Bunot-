<div align="center">

<img src="public/parol-mark.svg" width="88" alt="">

# Bunot!

**Secret Santa for the whole family, from one link.**

Draw names from your own phone, trade hints for a week,<br>
then find out who your Santa was, live on the TV.

### [▶ Play it: bunot-seven.vercel.app](https://bunot-seven.vercel.app)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0E2619?logo=nextdotjs)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-1F4732?logo=typescript&logoColor=white)
![Postgres on Supabase](https://img.shields.io/badge/Postgres-Supabase-D42F3F?logo=supabase&logoColor=white)

</div>

![Four phone screens: picking your name, the family tree lighting up as people join, the bowl of slips to draw from, and today's hint and guess](docs/images/phones.png)

*Bunot* is Filipino for "draw", as in drawing a name from a bowl. A *bunutan* is the family Secret Santa, and this is one that works even when half the family lives abroad.

No app to install. No email. No password. Just a name and a 4-digit PIN.

## How it plays

1. 🎄 **Make a room.** Add the names and the exchange date, and group people who live together so they never draw each other. A budget, wishlists and the guessing game are all optional.
2. 💬 **Drop the link in the group chat.** Everyone taps their name, sets a PIN and adds up to three wishes.
3. 🎁 **Draw.** Each person opens a folded slip that only they can see.
4. 🕵️ **Guessing Week.** Every day you send your person one true hint, and guess who your own Santa is.
5. 📺 **Reveal Night.** One by one on the TV: the last guess, the real Santa, then the letter they wrote.

![The TV on Reveal Night, with a wrong guess crossed out, the real Santa in gold, and their letter](docs/images/tv.png)

### The fun parts

- **The bowl.** Slips tumble, one rises out, a pause, then confetti. With sound, or without if you're hiding in a quiet room.
- **The family tree.** Everyone who joins becomes an ornament. The star lights up when the last person is in.
- **The drumroll.** On the TV, right before each real Santa's name.
- **Scan to join.** A QR code for everyone already in the room.
- **Sleeps until gifts,** a private gift checklist, snow, and a barrio full of parols.

![The TV before Reveal Night starts: snow falling over a row of bahay kubo strung with parols](docs/images/tv-waiting.png)

### Points

| Award | How to win it |
|---|---|
| **Best Detective** | 10 points if your final guess is right, plus 2 for each extra day you had it right |
| **Ninja Santa** | 3 points for every wrong guess your person made |
| **Consistent Santa** | 5 points for sending a hint every single day |

### Made for real families

- **One phone between everyone:** Party Mode passes it around. Each person draws with their own PIN and hides the slip before handing it on.
- **Kids:** a grown-up can play for them from their own phone, or they can have their own PIN.
- **Grandparents:** one tap for big text.
- **Late planners:** draw two days before Christmas and Guessing Week simply starts today.
- **Every year:** link next year's room to this one, and last year's pairs are kept apart.
- **Big clans:** 3 to 80 players in one room.
- **Whatever screen you have:** iPhones, Androids, laptops, and smart TVs from about 2020 on.

![Party Mode on one phone: tap your name or let the phone pick, open your slip, hide it and pass it on, until the star lights up](docs/images/party.png)

## No peeking

A Secret Santa app that leaks is just a list, so keeping secrets is the main feature.

- **Even the organizer** can't look up who drew whom.
- **The browser never touches the database.** Everything goes through the server, which checks who you are first. Every table is also locked with row-level security.
- **Leaky replies crash instead of sending.** Each reply must match a strict schema, so an extra field like a hint's author is an error, never a spoiler.
- **PINs are hashed with argon2.** Five wrong tries lock that name for 15 minutes.
- **The draw is one big circle**, picked with cryptographic randomness and tested on 10,000 random rooms.
- **Rooms delete themselves** 60 days after the exchange.

Two honest limits:

- The organizer can reset a forgotten PIN, so pick an organizer you trust. A reset signs that person out on every device, so it doesn't go unnoticed.
- Nobody can reset the organizer's own PIN. They can choose a new one, but only on a phone where they're still logged in.

## Run it

You need [Node.js 24](https://nodejs.org) or newer and [pnpm](https://pnpm.io).

```bash
git clone https://github.com/venstqs/Bunot-.git bunot
cd bunot
pnpm install
pnpm dev
```

Open <http://localhost:3000>. There's no database to set up: development runs a real Postgres inside the app and keeps its data in `.bunot-db/`. Delete that folder to start fresh.

**Want to see the whole game quickly?** Set the exchange date to tomorrow, and Guessing Week opens as soon as you draw.

| Command | What it does |
|---|---|
| `pnpm test` | Unit and API tests, including the privacy rules |
| `pnpm test:e2e --project=phone` | Plays a full room in a real browser, on phones and a TV (first run `pnpm exec playwright install chromium`) |
| `node scripts/old-browser.mjs <old chrome>` | Plays a full room in an old Chrome, like the one inside a 2020 TV |
| `pnpm lint` and `pnpm typecheck` | Code checks |
| `pnpm build` | Production build |

## Put it online

It's built for Vercel and Supabase.

1. Create a Supabase database and connect it to your Vercel project.
2. Set the variables below.
3. Run `pnpm migrate` with `POSTGRES_URL_NON_POOLING` set, to create the tables.
4. Deploy.

| Variable | For |
|---|---|
| `POSTGRES_URL` | The database |
| `SESSION_SECRET` | Signing logins; at least 32 random characters |
| `CRON_SECRET` | Protecting the daily job |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Optional: instant updates across screens |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional: the browser's side of instant updates |

Without the optional ones, screens check for news every few seconds instead.

## Under the hood

```
src/lib/contract.ts     every request and reply, in one file
src/server/             the draw, sessions, scoring and Reveal Night
src/app/api/            thin routes over src/server
src/components/room/    the screens
supabase/migrations/    tables and security rules
tests/                  unit, API and browser tests
```

Next.js, TypeScript, Tailwind CSS, Zod, Postgres, Vitest, fast-check and Playwright.

More detail: [API and data model](docs/CONTRACT.md), [product plan](docs/PLAN.md), [work log](docs/HANDOFF.md).

---

<div align="center">

Made for noisy families. Merry Christmas! 🎅

</div>
