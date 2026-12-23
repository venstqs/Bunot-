<div align="center">

<a href="https://bunot-seven.vercel.app"><img src="docs/images/banner.svg" width="100%" alt="Bunot! Secret Santa for the whole family, from one link. Snow falls on a row of bahay kubo strung with parols."></a>

Draw names from your own phone, trade hints for a week,<br>
then find out who your Santa was, live on the TV.

### [▶ Play it: bunot-seven.vercel.app](https://bunot-seven.vercel.app)

![Next.js 16](https://img.shields.io/badge/Next.js-16-0E2619?logo=nextdotjs)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-1F4732?logo=typescript&logoColor=white)
![Postgres on Supabase](https://img.shields.io/badge/Postgres-Supabase-D42F3F?logo=supabase&logoColor=white)
![Nothing to install](https://img.shields.io/badge/Install-nothing-F2C14E)
![3 to 80 players](https://img.shields.io/badge/Players-3_to_80-285A40)

[How it plays](#how-it-plays) · [Party night](#party-night-checklist) · [No peeking](#no-peeking) · [FAQ](#questions-titas-ask) · [Run it](#run-it)

<img src="docs/images/draw.gif" width="340" alt="Drawing a slip: the bowl tumbles, one slip rises out, unfolds in a burst of confetti, and shows the name Uncle Boy">

</div>

*Bunot* is Filipino for "draw", as in drawing a name from a bowl. A *bunutan* is the family Secret Santa, and this is one that works even when half the family lives abroad.

No app to install. No email. No password. Just a name and a 4-digit PIN.

![Four phone screens: picking your name, the family tree lighting up as people join, the bowl of slips to draw from, and today's hint and guess](docs/images/phones.png)

## How it plays

1. 🎄 **Make a room.** Add the names and the exchange date, and group people who live together so they never draw each other. A budget, wishlists and the guessing game are all optional.
2. 💬 **Drop the link in the group chat.** Everyone taps their name, sets a PIN and adds up to three wishes.
3. 🎁 **Draw.** Each person opens a folded slip that only they can see.
4. 🕵️ **Guessing Week.** Every day you send your person one true hint, and guess who your own Santa is.
5. 📺 **Reveal Night.** One by one on the TV: the last guess, the real Santa, then the letter they wrote.

![Reveal Night on the TV: Maria's wrong guess is crossed out, her real Santa appears in gold with confetti, then the letter they wrote](docs/images/reveal.gif)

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

## Party night checklist

**The day before**

- [ ] Everyone has opened the link, or you're ready to pass one phone around with Party Mode.
- [ ] You, the organizer, know your own PIN. Nobody can reset it for you, but you can choose a new one under **Organize the room** while you're logged in.
- [ ] Names are drawn, with time left to buy the gifts.

**An hour before**

- [ ] Open the room link in the TV's browser, log in and choose **TV screen**. If the TV won't cooperate, plug in a laptop.
- [ ] Press **Turn on the sound** and check that you can hear it.
- [ ] Close other heavy programs if a laptop is running the show.

**Showtime**

- [ ] Get everyone to the sofa and press **Start the night** on your phone. It becomes the remote.
- [ ] Take your time. The next step waits until you press the button, so there's room for screaming.

Running late? Reveal Night can start after midnight too.

## No peeking

A Secret Santa app that leaks is just a list, so keeping secrets is the main feature.

- **Even the organizer** can't look up who drew whom.
- **The browser never touches the database.** Everything goes through the server, which checks who you are first. Every table is also locked with row-level security.
- **Leaky replies crash instead of sending.** Each reply must match a strict schema, so an extra field like a hint's author is an error, never a spoiler.
- **PINs are hashed with argon2.** Five wrong tries lock that name for 15 minutes.
- **The draw is one big circle**, picked with cryptographic randomness and tested on 10,000 random rooms.
- **Rooms delete themselves** 60 days after the exchange.

### How the draw works

Everyone ends up in a single circle, so nobody draws themselves and nobody is left out. Household and keep-apart rules are checked for every link.

```mermaid
flowchart LR
    A([Aunt Baby]) -->|gives to| B([Junior])
    B -->|gives to| C([Maria])
    C -->|gives to| D([Uncle Boy])
    D -->|gives to| E([Lola Nena])
    E -->|gives to| A
    classDef green fill:#1f4732,stroke:#5cc489,color:#fbf7ef
    classDef red fill:#d42f3f,stroke:#a82230,color:#ffffff
    classDef gold fill:#f2c14e,stroke:#dcaa36,color:#0e2619
    class A,C,E green
    class B red
    class D gold
```

It shuffles until a circle fits the rules. If luck runs out, it searches for one step by step. If the rules make a circle impossible, it says so instead of bending them.

### Where a secret can go

```mermaid
flowchart TB
    P[Phones and TV] -->|asks| API[API routes]
    API --> S{Who is asking,<br>and is it time yet?}
    S -->|no| X[Refused]
    S -->|yes| DB[(Postgres)]
    DB --> Z{Exactly the<br>allowed fields?}
    Z -->|yes| P
    Z -->|no| X
    P -. blocked .-x DB
    classDef green fill:#1f4732,stroke:#5cc489,color:#fbf7ef
    classDef red fill:#d42f3f,stroke:#a82230,color:#ffffff
    classDef gold fill:#f2c14e,stroke:#dcaa36,color:#0e2619
    class P,API,DB green
    class S,Z gold
    class X red
```

When something changes, screens get a small "look again" signal with no names in it, then ask the server themselves.

### Two honest limits

- The organizer can reset a forgotten PIN, so pick an organizer you trust. A reset signs that person out on every device, so it doesn't go unnoticed.
- Nobody can reset the organizer's own PIN. They can choose a new one, but only on a phone where they're still logged in.

## Questions titas ask

<details>
<summary><b>Does everyone have to join before we draw?</b></summary>
<br>No. Draw whenever you like. Latecomers tap their name, set a PIN and open their slip after.
</details>

<details>
<summary><b>Can I add or remove someone after the draw?</b></summary>
<br>No. The circle is closed by then, and changing it would change who gives to whom. Check the list first.
</details>

<details>
<summary><b>Someone forgot their PIN.</b></summary>
<br>The organizer resets it under <b>Organize the room</b>, and they choose a new one. If you are the organizer, choose your own new PIN there, on a phone where you're still logged in.
</details>

<details>
<summary><b>Lola doesn't have a phone.</b></summary>
<br>Use Party Mode on anyone's phone. She draws with her own PIN, hides the slip and hands the phone back.
</details>

<details>
<summary><b>We don't do budgets, wishlists or games.</b></summary>
<br>Turn them off. What's left is a clean draw and a Reveal Night.
</details>

<details>
<summary><b>What if a hint goes too far?</b></summary>
<br>The organizer can hide it. They see the hint, but not who sent it or who it was for.
</details>

<details>
<summary><b>The bowl keeps mixing for a long time.</b></summary>
<br>A busy computer can need a few seconds to start its speakers. Let it finish, your slip is coming.
</details>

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

| Part | Built with |
|---|---|
| Screens | Next.js, React, TypeScript, Tailwind CSS |
| Data | Postgres on Supabase; PGlite on your own computer |
| Contract | Zod schemas for every request and reply |
| Sound | Made on the spot by the browser, with no audio files |
| Tests | Vitest, fast-check and Playwright: over 100 unit and API tests, plus whole games in real browsers |

More detail: [API and data model](docs/CONTRACT.md), [product plan](docs/PLAN.md), [work log](docs/HANDOFF.md).

---

<div align="center">

<img src="public/parol-mark.svg" width="48" alt="">

**Made for noisy families. Merry Christmas!** 🎅

[Start your family's room](https://bunot-seven.vercel.app/new)

</div>
