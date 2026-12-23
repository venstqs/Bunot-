"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button, buttonClasses, ErrorNote } from "@/components/ui";
import { api, ApiRequestError } from "@/lib/api-client";
import type { Me, MyKeepsake, RevealCard, RevealState } from "@/lib/contract";
import { Holly } from "../decor/Decor";
import { CopyButton } from "./CopyButton";
import { Awards, ScoreList, useLeaderboard } from "./Scores";
import { errorText } from "./useRoom";

/** What the organizer's button does next, in plain words. */
export function nextLabel(card: RevealCard, total: number, hasScores: boolean) {
  if (card.step === "guess") return "Show the real Santa";
  if (card.step === "santa") return "Show the letter";
  if (card.index + 1 < total) return "Next person";
  return hasScores ? "Finish and show the scores" : "Finish the night";
}

export function useReveal(code: string, version: number) {
  const [state, setState] = useState<RevealState | null>(null);
  const [error, setError] = useState<ApiRequestError | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setState(await api.getReveal(code));
      setError(null);
    } catch (e) {
      if (e instanceof ApiRequestError) setError(e);
    }
  }, [code]);
  useEffect(() => {
    // Everything it sets happens after a network reply.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, version]);

  async function next() {
    if (!state || state.phase === "finished" || busy) return;
    setBusy(true);
    try {
      const from =
        state.phase === "in_progress" ? { index: state.card.index, step: state.card.step } : null;
      setState(await api.nextReveal(code, { from }));
      setError(null);
    } catch (e) {
      // Someone else moved it on; just catch up.
      if (e instanceof ApiRequestError && e.code === "stale") await load();
      else if (e instanceof ApiRequestError) setError(e);
    } finally {
      setBusy(false);
    }
  }
  return { state, error, busy, load, next };
}

/** On a phone, during the night: what the TV shows, and the remote for the organizer. */
export function RevealTonight({ me, version, onChange }: { me: Me; version: number; onChange: () => void }) {
  const { state, error, busy, next } = useReveal(me.room.code, version);
  if (!state) return error ? <ErrorNote>{error.message}</ErrorNote> : <p className="text-muted">Loading…</p>;
  if (state.phase !== "in_progress") return null;
  const { card, total } = state;
  const hasWeek = me.room.hulaDays > 0;
  return (
    <div>
      <p className="text-muted">
        Reveal Night, {card.index + 1} of {total}
      </p>
      <h1 className="mt-1 font-condensed text-6xl leading-[0.9] font-extrabold break-words">
        {card.player.displayName}
      </h1>
      <dl className="mt-6 space-y-5">
        {hasWeek ? (
          <div>
            <dt className="text-muted">Guessed</dt>
            <dd className="text-2xl font-bold break-words">{card.finalGuess?.displayName ?? "No one"}</dd>
          </div>
        ) : null}
        {card.step !== "guess" ? (
          <div>
            <dt className="text-muted">{card.guessedRight ? "And got it right" : "The real Santa"}</dt>
            <dd className="font-condensed text-5xl leading-none font-extrabold break-words text-gold">
              {card.santa.displayName}
            </dd>
          </div>
        ) : null}
      </dl>
      {card.step === "liham" ? (
        <Letter to={card.player.displayName} from={card.santa.displayName} text={card.liham} />
      ) : null}

      {me.player.isOrganizer ? (
        <div className="sticky bottom-4 mt-8 space-y-3">
          <ErrorNote>{error?.message}</ErrorNote>
          <Button
            size="lg"
            fullWidth
            loading={busy}
            className="min-h-[72px] text-lg"
            onClick={() => void next().then(onChange)}
          >
            {nextLabel(card, total, hasWeek)}
          </Button>
        </div>
      ) : (
        <p className="mt-8 text-sm text-muted">The organizer moves this along. Watch the TV.</p>
      )}
    </div>
  );
}

export function Letter({ to, from, text }: { to: string; from: string; text: string | null }) {
  return (
    <div className="relative mt-6 rounded-slip bg-paper p-6 text-ink">
      <Holly className="absolute -top-4 right-3 w-16" />
      <p className="pr-16 text-sm text-ink-berry">A letter for {to}</p>
      {text ? (
        <p className="mt-2 leading-relaxed break-words whitespace-pre-wrap">{text}</p>
      ) : (
        <p className="mt-2 text-ink-soft">{from} didn&apos;t write one. Ask them for a hug instead.</p>
      )}
      <p className="mt-3 font-semibold">{from}</p>
    </div>
  );
}

/** After the night: your Santa, their letter, and the scores, until the room is deleted. */
export function AfterTheNight({ me, version }: { me: Me; version: number }) {
  const [mine, setMine] = useState<MyKeepsake | null>(null);
  const [familyKey, setFamilyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const board = useLeaderboard(me.room.code, version);
  // No hints or guesses means nothing to score.
  const hasScores = me.room.hulaDays > 0;
  const { id, isOrganizer } = me.player;
  const { code } = me.room;

  useEffect(() => {
    api.getKeepsake().then(setMine, (e: unknown) => setError(errorText(e)));
    if (isOrganizer) api.getSettings(code).then((s) => setFamilyKey(s.familyKey), () => {});
  }, [id, isOrganizer, code]);

  return (
    <div className="space-y-12">
      <ErrorNote>{error}</ErrorNote>
      {mine ? (
        <section>
          <p className="text-muted">
            {mine.guessedRight ? "You guessed it. Your Santa was" : "Your Santa was"}
          </p>
          <h1 className="font-condensed text-6xl leading-[0.9] font-extrabold break-words text-gold">
            {mine.santa.displayName}
          </h1>
          <Letter to={me.player.displayName} from={mine.santa.displayName} text={mine.liham} />
        </section>
      ) : null}
      {hasScores && board?.awards ? (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Awards</h2>
          <Awards awards={board.awards} />
        </section>
      ) : null}
      {hasScores && board ? (
        <section>
          <h2 className="mb-2 text-2xl font-bold">Scores</h2>
          <ScoreList board={board} />
        </section>
      ) : null}
      {familyKey ? (
        <section className="rounded-panel bg-card p-5">
          <h2 className="text-xl font-bold">Doing this again next year?</h2>
          <p className="mt-2 leading-relaxed text-muted">
            Save this link and use it to make next year&apos;s room. It keeps this year&apos;s pairs
            apart. This room is deleted 60 days after the exchange.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <CopyButton path={`/new?family=${familyKey}`} label="Copy next year's link" />
            <Link href={`/new?family=${familyKey}`} className={buttonClasses({ variant: "ghost" })}>
              Make a room now
            </Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}
