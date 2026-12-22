"use client";

import Link from "next/link";
import { useState } from "react";
import { useElderMode } from "@/components/providers/ElderModeProvider";
import { Button, Modal, buttonClasses } from "@/components/ui";
import { BunotSlip } from "./BunotSlip";

/** The month, in order. Dates follow a room exchanging on Dec 24 with a 5-day Hula Week. */
const MONTH = [
  {
    when: "Early December",
    title: "Everyone joins",
    body: "Open the link from the group chat, tap your name and set a 4-digit PIN. Add up to three wishes.",
  },
  {
    when: "Draw day",
    title: "The organizer locks the room",
    body: "Everyone gets one monito, in one big circle. No one draws themselves, and last year's pairs stay apart.",
  },
  {
    when: "Dec 19 to 23",
    title: "Hula Week",
    body: "Each day you send your monito one true hint, and guess who your own Santa is.",
  },
  {
    when: "Dec 24",
    title: "Reveal Night on the TV",
    body: "One by one: their last guess, their real Santa, then the Liham their Santa wrote them.",
  },
] as const;

const POINTS = [
  {
    award: "Best Detective",
    rule: "10 points for guessing your Santa on the last day, plus 2 for every earlier day you already had it right.",
  },
  { award: "Ninja Santa", rule: "3 points for every day your monito guessed someone else." },
  { award: "Consistent Santa", rule: "5 points for sending a hint every single day." },
] as const;

export function LandingContent() {
  const { isElder } = useElderMode();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
      <section className="grid items-center gap-x-12 gap-y-6 pt-10 pb-16 sm:pt-16 md:grid-cols-[1.15fr_1fr] md:pb-24">
        <div>
          <h1 className="font-condensed text-[clamp(3.5rem,15vw,6.25rem)] leading-[0.88] font-extrabold tracking-[-0.01em] text-warm">
            Bunutan ng pamilya, sa isang link.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted">
            Make a room, drop the link in the family group chat, and everyone draws their monito
            from their own phone. Then a week of hints, and the big reveal on the TV.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Button size="lg" onClick={() => setCreateOpen(true)}>
              Create a room
            </Button>
            <p className="text-sm text-muted">Got a link from family? Just open it.</p>
          </div>
        </div>

        {!isElder ? <BunotSlip /> : null}
      </section>

      {!isElder ? (
        <>
          <section aria-labelledby="month-heading" className="border-t border-border-subtle py-14">
            <h2 id="month-heading" className="font-condensed text-5xl leading-none font-extrabold">
              How the month goes
            </h2>
            <ol className="mt-10 grid gap-x-10 md:grid-cols-4">
              {MONTH.map((step, i) => (
                <li
                  key={step.title}
                  className="relative border-l-2 border-gold/35 pb-10 pl-6 last:pb-0 md:border-t-2 md:border-l-0 md:pt-6 md:pb-0 md:pl-0"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[7px] top-1 h-3 w-3 rounded-full md:-top-[7px] md:left-0 ${
                      i === MONTH.length - 1 ? "bg-gold" : "bg-ground ring-2 ring-gold"
                    }`}
                  />
                  <p className="text-sm font-semibold text-gold">{step.when}</p>
                  <h3 className="mt-1 text-xl font-bold leading-snug">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="points-heading" className="border-t border-border-subtle py-14">
            <h2 id="points-heading" className="font-condensed text-5xl leading-none font-extrabold">
              Points on Reveal Night
            </h2>
            <dl className="mt-8 divide-y divide-border-subtle">
              {POINTS.map((p) => (
                <div key={p.award} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
                  <dt className="font-display text-xl font-bold text-warm">{p.award}</dt>
                  <dd className="max-w-[38rem] leading-relaxed text-muted">{p.rule}</dd>
                </div>
              ))}
            </dl>
          </section>
        </>
      ) : null}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Creating a room comes next"
        description="The steps for making a room arrive in Phase 1. Until then, every piece of the app is on the gallery page."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Close
            </Button>
            <Link
              href="/gallery"
              onClick={() => setCreateOpen(false)}
              className={buttonClasses({ variant: "primary" })}
            >
              Open the gallery
            </Link>
          </>
        }
      >
        {null}
      </Modal>
    </div>
  );
}
