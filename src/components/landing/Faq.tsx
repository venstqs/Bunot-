const QUESTIONS = [
  {
    q: "Do we need to download an app?",
    a: "No. Bunot! is a website. Everyone opens the same link in the browser on their phone, laptop or TV.",
  },
  {
    q: "Does everyone need an email or an account?",
    a: "No. You tap your name and choose a 4‑digit PIN. That PIN is how you get back in on your own phone.",
  },
  {
    q: "What if not everyone has a phone?",
    a: "Use Party Mode. After the draw, one phone goes around the room: each person taps their name, sets a PIN, opens their slip, hides it and hands the phone on.",
  },
  {
    q: "Will it work on our TV?",
    a: "On most smart TVs from about 2020 on: open the TV link in the TV's own browser. If yours is older or has no browser, connect a laptop to it or cast the screen.",
  },
  {
    q: "What if someone forgets their PIN?",
    a: "The organizer can reset it, and that person sets a new one. After 5 wrong tries, a name locks for 15 minutes, so no one can guess their way in.",
  },
  {
    q: "Can the organizer see who got whom?",
    a: "No. The organizer runs the room but only sees the person they drew, like everyone else.",
  },
  {
    q: "Can we keep people in the same house from drawing each other?",
    a: "Yes. Put them in the same household and they never will. You can also keep any two people apart, like a couple living in different places. Last year's pairs can be kept apart too.",
  },
  {
    q: "Do we need a budget, wishlists and all that?",
    a: "No. The budget, wishlists, and hints and guesses are all optional. Turn them off and it's simply draw, give and reveal.",
  },
  {
    q: "How many people can play?",
    a: "From 3 to 80 in one room: enough for the whole extended family.",
  },
  {
    q: "Can the kids join?",
    a: "Yes. Mark them as kids and choose a grown-up to play for them from their own phone. Older kids can have their own PIN instead.",
  },
  {
    q: "What happens to our room after Christmas?",
    a: "The room and everything in it, including wishes, hints and letters, is deleted 60 days after the exchange.",
  },
] as const;

export function Faq() {
  return (
    <div className="divide-y divide-border-subtle border-y border-border-subtle">
      {QUESTIONS.map(({ q, a }) => (
        <details key={q} className="group">
          <summary className="flex min-h-[var(--bunot-touch-min)] cursor-pointer list-none items-center justify-between gap-4 py-5 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
            {q}
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-xl leading-none text-berry transition-transform duration-150 group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="max-w-[40rem] pb-6 leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
