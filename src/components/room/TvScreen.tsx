"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Barrio, Holly, Snowfall } from "@/components/decor/Decor";
import { playChime, playDrumroll, SOUND_KEY } from "@/components/lib/sound";
import { useStored } from "@/components/lib/useStored";
import { buttonClasses, Confetti } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { RevealCard } from "@/lib/contract";
import { nextLabel, useReveal } from "./RevealNight";
import { Awards, ScoreList, useLeaderboard } from "./Scores";
import { useLive } from "./useRoom";

/** The drumroll between "It was" and the name. */
const DRUMROLL_MS = 1_300;

/** Reveal Night, sized for a TV across the room. Everything scales with the screen. */
export function TvScreen({ code }: { code: string }) {
  const { state, error, busy, load, next } = useReveal(code, 0);
  const [room, setRoom] = useState<{ name: string; isOrganizer: boolean; hasWeek: boolean } | null>(null);
  useLive(code, load, 2_500);

  useEffect(() => {
    api.getMe().then(
      (me) => setRoom({ name: me.room.name, isOrganizer: me.player.isOrganizer, hasWeek: me.room.hulaDays > 0 }),
      () => {}, // Not logged in: the reveal reply says so on screen.
    );
  }, []);

  const card = state?.phase === "in_progress" ? state.card : null;
  const canRun = room?.isOrganizer === true && card !== null;
  useEffect(() => {
    if (!canRun) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight" && !event.repeat) void next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Browsers stay silent until someone taps the page, so the TV has to be asked once.
  const [hasSound, setHasSound] = useState(false);
  const [, saveSound] = useStored(SOUND_KEY);
  const lastStep = useRef<string | null>(null);
  const step = card ? `${card.index} ${card.step}` : (state?.phase ?? null);
  useEffect(() => {
    const isNew = lastStep.current !== null && lastStep.current !== step;
    lastStep.current = step;
    if (!hasSound || !isNew) return;
    if (step === "finished") playChime();
    if (!step?.endsWith(" santa")) return;
    playDrumroll(DRUMROLL_MS);
    const timer = window.setTimeout(playChime, DRUMROLL_MS);
    return () => window.clearTimeout(timer);
  }, [step, hasSound]);

  const hasWeek = room?.hasWeek ?? true;
  let content: ReactNode;
  if (error && !state) {
    content = (
      <Center>
        <h1 className="font-condensed text-[clamp(3rem,8vw,8rem)] leading-[0.9] font-extrabold">Reveal Night</h1>
        <p className="mt-6 text-[clamp(1.1rem,2vw,2rem)] text-muted">{error.message}</p>
        {error.code === "unauthorized" ? (
          <Link href={`/r/${code}`} className={buttonClasses({ size: "lg", className: "mt-8" })}>
            Log in on this screen
          </Link>
        ) : null}
      </Center>
    );
  } else if (!state) {
    content = <Center><p className="text-2xl text-muted">Loading…</p></Center>;
  } else if (state.phase === "not_started") {
    content = (
      <Center>
        <p className="text-[clamp(1.1rem,2.2vw,2.25rem)] text-muted">{room?.name}</p>
        <h1 className="mt-2 font-condensed text-[clamp(4rem,14vw,15rem)] leading-[0.85] font-extrabold">Reveal Night</h1>
        <p className="mt-8 text-[clamp(1.1rem,2.2vw,2.25rem)] text-muted">
          Get everyone to the sofa. The organizer starts it from their phone.
        </p>
        {/* Lifts the words clear of the rooftops. */}
        <div className="h-[24vh]" />
        <div className="absolute inset-x-0 bottom-0 -z-10">
          <Barrio className="h-[22vh] min-h-0" />
          <div className="h-[10vh] bg-card" />
        </div>
      </Center>
    );
  } else if (state.phase === "finished") {
    content = <Finale code={code} name={room?.name ?? ""} hasScores={hasWeek} />;
  } else {
    content = <Card card={state.card} total={state.total} hasWeek={hasWeek} />;
  }

  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-ground px-[5vw] py-[4vh]">
      <Snowfall forever />
      {content}
      <div className="fixed right-[2vw] bottom-[2vh] flex items-center gap-4 text-sm text-muted">
        {!hasSound && state && state.phase !== "finished" ? (
          <button
            type="button"
            onClick={() => {
              saveSound("on");
              setHasSound(true);
              playChime();
            }}
            className={buttonClasses({ variant: "secondary" })}
          >
            Turn on the sound
          </button>
        ) : null}
        {canRun && card && state?.phase === "in_progress" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void next()}
            className={buttonClasses({ variant: "secondary" })}
          >
            {nextLabel(card, state.total, hasWeek)}
          </button>
        ) : (
          <Link href={`/r/${code}`} className="p-3 underline underline-offset-4">
            Leave the TV screen
          </Link>
        )}
      </div>
    </div>
  );
}

const Center = ({ children }: { children: ReactNode }) => (
  <div className="flex min-h-full flex-col items-center justify-center text-center">{children}</div>
);

/** Long letters get smaller type before they need scrolling. */
function letterSize({ length }: string) {
  if (length < 250) return "text-[clamp(1.1rem,2.5vw,3rem)]";
  return length < 700 ? "text-[clamp(1.1rem,1.8vw,3rem)]" : "text-[clamp(1.1rem,1.3vw,3rem)]";
}

function Card({ card, total, hasWeek }: { card: RevealCard; total: number; hasWeek: boolean }) {
  const showSanta = card.step !== "guess";
  const label = "text-[clamp(1.1rem,2.2vw,2.5rem)] text-muted";
  const isLetter = card.step === "liham";
  return (
    <div aria-live="polite" className="flex min-h-full flex-col">
      <p className="text-[clamp(1rem,1.6vw,1.75rem)] text-muted">
        {card.index + 1} of {total}
      </p>
      <div className={`my-auto grid items-center gap-[4vw] ${isLetter ? "md:grid-cols-[1fr_1.1fr]" : ""}`}>
        <div className="min-w-0">
          <h1
            className={`font-condensed leading-[0.88] font-extrabold break-words ${
              isLetter ? "text-[clamp(2.5rem,6vw,7rem)]" : "text-[clamp(3.5rem,11vw,13rem)]"
            }`}
          >
            {card.player.displayName}
          </h1>
          {hasWeek ? (
            <p className={`${label} mt-[3vh]`}>
              {card.finalGuess ? "thinks their Santa is" : "never made a guess"}
            </p>
          ) : !showSanta ? (
            <p className={`${label} mt-[3vh]`}>Your Secret Santa is…</p>
          ) : null}
          {card.finalGuess ? (
            <p
              className={`font-condensed text-[clamp(2rem,5.5vw,6.5rem)] leading-none font-extrabold break-words ${
                showSanta && !card.guessedRight ? "text-muted line-through decoration-berry decoration-[0.08em]" : ""
              }`}
            >
              {card.finalGuess.displayName}
            </p>
          ) : null}
          {showSanta ? (
            <div key={`santa ${card.index}`} className="relative mt-[3vh] motion-safe:animate-[bunot-fade-up_0.5s_ease-out]">
              <p className={label}>{!hasWeek ? "It was" : card.guessedRight ? "And that's right. It was" : "It was really"}</p>
              <p
                style={{ animationDelay: `${DRUMROLL_MS}ms` }}
                className={`origin-left font-condensed leading-[0.88] font-extrabold break-words text-gold motion-safe:animate-[bunot-stamp_0.35s_cubic-bezier(.2,1.4,.4,1)_both] ${
                  isLetter ? "text-[clamp(3rem,7.5vw,9rem)]" : "text-[clamp(4rem,12vw,14rem)]"
                }`}
              >
                {card.santa.displayName}
              </p>
              <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/3 scale-[2.4]">
                <Confetti wait={DRUMROLL_MS} />
              </div>
            </div>
          ) : null}
        </div>
        {isLetter ? (
          <div
            key={`letter ${card.index}`}
            className="relative max-h-[78vh] min-w-0 overflow-y-auto rounded-slip bg-paper p-[3vw] text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)] motion-safe:animate-[bunot-fade-up_0.5s_ease-out]"
          >
            <Holly className="absolute top-[1vw] right-[1vw] w-[clamp(4rem,8vw,9rem)]" />
            <p className="pr-[8vw] text-[clamp(1rem,1.6vw,1.75rem)] text-ink-berry">A letter for {card.player.displayName}</p>
            {card.liham ? (
              <p className={`mt-[1.5vh] leading-snug break-words whitespace-pre-wrap ${letterSize(card.liham)}`}>
                {card.liham}
              </p>
            ) : (
              <p className="mt-[1.5vh] text-[clamp(1.1rem,2.2vw,2.5rem)] text-ink-soft">
                No letter this time. A hug will do.
              </p>
            )}
            <p className="mt-[2vh] text-[clamp(1rem,1.8vw,2rem)] font-semibold">{card.santa.displayName}</p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Finale({ code, name, hasScores }: { code: string; name: string; hasScores: boolean }) {
  const board = useLeaderboard(code, "final");
  return (
    <div className="min-h-full">
      <p className="text-[clamp(1rem,1.6vw,1.75rem)] text-muted">{name}</p>
      <h1 className="font-condensed text-[clamp(3rem,7vw,8rem)] leading-[0.9] font-extrabold">That&apos;s everyone.</h1>
      {!hasScores ? (
        <p className="mt-[4vh] text-[clamp(1.25rem,2.6vw,3rem)] text-muted">
          Merry Christmas. Your letter is waiting on your phone.
        </p>
      ) : null}
      {hasScores && board?.awards ? (
        <div className="mt-[4vh] grid gap-[4vw] md:grid-cols-[1.2fr_1fr]">
          <Awards awards={board.awards} large />
          <div className="text-xl">
            <ScoreList board={board} max={8} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
