"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useElderMode } from "@/components/providers/ElderModeProvider";
import { Button, Modal, buttonClasses } from "@/components/ui";
import { BunotSlip } from "./BunotSlip";
import { Faq } from "./Faq";
import { HulaPreview } from "./HulaPreview";
import { TvPreview } from "./TvPreview";

/** The month, in order. Dates follow a room exchanging on Dec 24 with a 5-day Guessing Week. */
const MONTH = [
  {
    when: "Early December",
    title: "Everyone joins",
    body: "Open the link from the group chat, tap your name and set a 4‑digit PIN. Add up to three wishes.",
  },
  {
    when: "Draw day",
    title: "The organizer locks the room",
    body: "Everyone gets one person to give to, in one big circle. No one draws themselves, and last year's pairs stay apart.",
  },
  {
    when: "Dec 19 to 23",
    title: "Guessing Week",
    body: "Each day you send the person you drew one true hint, and guess who your own Santa is.",
  },
  {
    when: "Dec 24",
    title: "Reveal Night on the TV",
    body: "One by one: their last guess, their real Santa, then the letter their Santa wrote them.",
  },
] as const;

const SECRETS = [
  { what: "Who you drew", until: "Only you ever see it. Not the organizer, not the person next to you." },
  { what: "Who sent a hint", until: "Hints arrive with the day, never a name." },
  { what: "Everyone's guesses", until: "Sealed until Reveal Night, so no one can play off anyone else." },
  { what: "Each letter", until: "Sealed until its own moment on the TV." },
] as const;

const FAMILY = [
  { title: "Any phone, even Grandma's", body: "It runs in the browser on old Androids, iPhones, laptops and smart TVs." },
  { title: "Big text with one tap", body: "Bigger words and one button per screen, for anyone who needs it." },
  { title: "No accounts", body: "No email, no password, no sign-up. A name and a 4‑digit PIN." },
  { title: "Your budget, in pesos", body: "Set it once, and everyone sees it right next to their person's wishes." },
] as const;

const POINTS = [
  {
    award: "Best Detective",
    rule: "10 points for guessing your Santa on the last day, plus 2 for every earlier day you already had it right.",
  },
  { award: "Ninja Santa", rule: "3 points for every day the person you drew guessed someone else." },
  { award: "Consistent Santa", rule: "5 points for sending a hint every single day." },
] as const;

function Section(props: { id: string; title: string; intro?: string; children: ReactNode }) {
  return (
    <section aria-labelledby={props.id} className="border-t border-border-subtle py-16 sm:py-20">
      <h2 id={props.id} className="font-condensed text-[clamp(2.75rem,9vw,4rem)] leading-[0.95] font-extrabold">
        {props.title}
      </h2>
      {props.intro ? <p className="mt-4 max-w-[36rem] text-lg leading-relaxed text-muted">{props.intro}</p> : null}
      {props.children}
    </section>
  );
}

export function LandingContent() {
  const { isElder } = useElderMode();
  const [createOpen, setCreateOpen] = useState(false);
  const create = (
    <Button size="lg" onClick={() => setCreateOpen(true)}>
      Create a room
    </Button>
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-5 sm:px-8">
      <section className="grid items-center gap-x-12 gap-y-6 pt-10 pb-16 sm:pt-16 md:grid-cols-[1.15fr_1fr] md:pb-24">
        <div>
          <h1 className="font-condensed text-[clamp(3.5rem,15vw,6.25rem)] leading-[0.88] font-extrabold tracking-[-0.01em] text-warm">
            Secret Santa for the whole family, from one link.
          </h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted">
            Make a room, drop the link in the family group chat, and everyone draws a name from
            their own phone. Then a week of hints, and the big reveal on the TV.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {create}
            <p className="text-sm text-muted">Got a link from family? Just open it.</p>
          </div>
        </div>

        {!isElder ? <BunotSlip /> : null}
      </section>

      {!isElder ? (
        <>
          <Section id="month-heading" title="How December goes">
            <ol className="mt-10 grid gap-x-10 md:grid-cols-4">
              {MONTH.map((step, i) => (
                <li
                  key={step.title}
                  className="relative border-l-2 border-gold/35 pb-10 pl-6 last:pb-0 md:border-t-2 md:border-l-0 md:pt-6 md:pb-0 md:pl-0"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[7px] top-1 h-3 w-3 rounded-full md:-top-[7px] md:left-0 ${
                      i === MONTH.length - 1 ? "bg-berry ring-4 ring-berry/30" : "bg-ground ring-2 ring-gold"
                    }`}
                  />
                  <p className="text-sm font-semibold text-gold">{step.when}</p>
                  <h3 className="mt-1 text-xl font-bold leading-snug">{step.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </Section>

          <section
            aria-labelledby="hula-heading"
            className="grid items-center gap-12 border-t border-border-subtle py-16 sm:py-20 md:grid-cols-2"
          >
            <div>
              <h2 id="hula-heading" className="font-condensed text-[clamp(2.75rem,9vw,4rem)] leading-[0.95] font-extrabold">
                One hint and one guess, every day.
              </h2>
              <p className="mt-4 max-w-[30rem] text-lg leading-relaxed text-muted">
                Every morning your Santa sends one true hint, answering a prompt like &ldquo;Describe yourself
                as a snack.&rdquo; You pick who you think it is. Change your mind tomorrow.
              </p>
              <p className="mt-4 max-w-[30rem] leading-relaxed text-muted">
                The organizer can hide a hint that gives too much away.
              </p>
            </div>
            <HulaPreview />
          </section>

          <Section
            id="reveal-heading"
            title="Reveal Night, on the TV"
            intro="Put the room on the TV and run it from the organizer's phone. Each person gets their moment: the guess, the real Santa, then the letter their Santa wrote them."
          >
            <div className="mt-12">
              <TvPreview />
            </div>
          </Section>

          <section
            aria-labelledby="secret-heading"
            className="grid gap-10 border-t border-border-subtle py-16 sm:py-20 md:grid-cols-[1fr_1.3fr]"
          >
            <div>
              <h2 id="secret-heading" className="font-condensed text-[clamp(3.25rem,12vw,5.5rem)] leading-[0.9] font-extrabold">
                No peeking.
              </h2>
              <p className="mt-4 max-w-[26rem] text-lg leading-relaxed text-muted">
                Not even the organizer. Each secret stays sealed until its moment.
              </p>
            </div>
            <dl className="space-y-7">
              {SECRETS.map((s) => (
                <div key={s.what} className="grid grid-cols-[auto_1fr] gap-x-4">
                  <span aria-hidden="true" className="mt-1.5 h-3.5 w-3.5 rounded-full bg-berry ring-4 ring-berry/25" />
                  <div>
                    <dt className="font-display text-xl font-bold">{s.what}</dt>
                    <dd className="mt-1 leading-relaxed text-muted">{s.until}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </section>

          <Section id="family-heading" title="Made for the whole family">
            <div className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2">
              {FAMILY.map((f) => (
                <div key={f.title}>
                  <h3 className="text-xl font-bold">{f.title}</h3>
                  <p className="mt-1.5 max-w-[26rem] leading-relaxed text-muted">{f.body}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="points-heading" title="Points on Reveal Night">
            <dl className="mt-8 divide-y divide-border-subtle">
              {POINTS.map((p) => (
                <div key={p.award} className="grid gap-1 py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
                  <dt className="font-display text-xl font-bold text-warm">{p.award}</dt>
                  <dd className="max-w-[38rem] leading-relaxed text-muted">{p.rule}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="faq-heading" title="Questions">
            <div className="mt-8">
              <Faq />
            </div>
          </Section>

          <section className="border-t border-border-subtle py-20 text-center sm:py-28">
            <h2 className="font-condensed text-[clamp(3.25rem,13vw,6rem)] leading-[0.9] font-extrabold">
              Ready when your family is.
            </h2>
            <p className="mx-auto mt-4 max-w-[28rem] text-lg leading-relaxed text-muted">
              A room name, a budget, the exchange date and everyone&apos;s names. That&apos;s all you need.
            </p>
            <div className="mt-8 flex justify-center">{create}</div>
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
