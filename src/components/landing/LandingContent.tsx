"use client";

import Link from "next/link";
import { useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { useElderMode } from "@/components/providers/ElderModeProvider";
import {
  Badge,
  Button,
  Card,
  CardDescription,
  CardTitle,
  Modal,
  buttonClasses,
} from "@/components/ui";

const STEPS = [
  {
    step: "1",
    title: "Tap your name & PIN",
    body: "Open the shared family link, pick your name, and set a 4-digit PIN. No email or password needed.",
  },
  {
    step: "2",
    title: "Spin the tambiolo",
    body: "Everyone gets one secret monito in a single fair cycle — no self-draws, blocked pairs, or repeats.",
  },
  {
    step: "3",
    title: "Play Hula Week",
    body: "Each day, send one anonymous true hint to your monito and guess who your Secret Santa is.",
  },
  {
    step: "4",
    title: "TV Reveal Night",
    body: "Walk through every final guess, real Santa, and heartfelt Liham on the big screen together.",
  },
] as const;

const AWARDS = [
  {
    title: "Best Detective",
    description: "Nailed the final guess — plus bonus points for every earlier day right.",
  },
  {
    title: "Ninja Santa",
    description: "Kept your monito guessing the wrong name all week long.",
  },
  {
    title: "Consistent Santa",
    description: "Showed up and sent a hint on every single day of Hula Week.",
  },
] as const;

export function LandingContent() {
  const { isElder } = useElderMode();
  const [phaseModalOpen, setPhaseModalOpen] = useState(false);

  return (
    <PageShell size="standard">
      <Card variant="highlight" padding="lg" className="text-center sm:text-left">
        <Badge tone="gold" className="mx-auto sm:mx-0">
          One link · No app to install
        </Badge>

        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-warm sm:text-4xl">
          Family bunutan, without the folded paper.
        </h1>

        <p className="mt-3 max-w-xl text-base leading-relaxed text-muted">
          Create a room with your PHP budget and exchange date, share one link in the family
          group chat, and run everything from the tambiolo draw to Hula Week and Reveal Night in
          any phone, laptop, or TV browser.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/gallery"
            className={buttonClasses({
              variant: "primary",
              size: "lg",
              fullWidth: true,
              className: "sm:w-auto sm:px-7",
            })}
          >
            Open Component Gallery
          </Link>

          {!isElder ? (
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              className="sm:w-auto"
              onClick={() => setPhaseModalOpen(true)}
            >
              Preview Create Room (Phase 1)
            </Button>
          ) : null}
        </div>

        {isElder ? (
          <p className="mt-4 text-sm text-[var(--bunot-gold-soft-text)]">
            Big text mode is on — showing larger text and one main button at a time.
          </p>
        ) : null}
      </Card>

      {!isElder ? (
        <>
          <section aria-labelledby="how-it-works-heading" className="mt-8">
            <h2
              id="how-it-works-heading"
              className="font-display text-xl font-bold text-warm sm:text-2xl"
            >
              How your family plays
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {STEPS.map((item) => (
                <Card key={item.step} variant="default" padding="md">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold font-display text-sm font-extrabold text-gold-ink tabular-nums"
                    >
                      {item.step}
                    </span>
                    <div className="min-w-0">
                      <CardTitle className="text-base">{item.title}</CardTitle>
                      <CardDescription className="mt-1">{item.body}</CardDescription>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </section>

          <section aria-labelledby="awards-heading" className="mt-8">
            <h2
              id="awards-heading"
              className="font-display text-xl font-bold text-warm sm:text-2xl"
            >
              Reveal Night awards
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {AWARDS.map((award) => (
                <Card key={award.title} variant="inset" padding="md">
                  <Badge tone="gold" size="sm">
                    Award
                  </Badge>
                  <CardTitle className="mt-2.5 text-base">{award.title}</CardTitle>
                  <CardDescription className="mt-1">{award.description}</CardDescription>
                </Card>
              ))}
            </div>
          </section>
        </>
      ) : null}

      <Modal
        open={phaseModalOpen}
        onClose={() => setPhaseModalOpen(false)}
        title="Coming in Phase 1"
        description="The Create Room wizard, Join Room screen, PIN login, and wishlist editor arrive next in Phase 1."
        footer={
          <>
            <Button variant="ghost" onClick={() => setPhaseModalOpen(false)}>
              Close
            </Button>
            <Link
              href="/gallery"
              onClick={() => setPhaseModalOpen(false)}
              className={buttonClasses({ variant: "primary" })}
            >
              Preview components
            </Link>
          </>
        }
      >
        <Card variant="inset" padding="sm">
          <p className="text-sm leading-relaxed text-muted">
            Phase 0 puts the design tokens, core UI building blocks, and the Dela Cruz family
            mock room in place so every screen matches from day one.
          </p>
        </Card>
      </Modal>
    </PageShell>
  );
}
