"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Chip, ErrorNote, ProgressBar, TextArea } from "@/components/ui";
import { api } from "@/lib/api-client";
import { LIMITS, type HulaView } from "@/lib/contract";
import { errorText } from "./useRoom";

/** One Guessing Week day: the hint from your Santa, your guess, and the hint you send. */
export function Today({ version }: { version: number }) {
  const [view, setView] = useState<HulaView | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setView(await api.getHula());
      setError(null);
    } catch (e) {
      setError(errorText(e));
    }
  }, []);
  useEffect(() => {
    // Everything it sets happens after a network reply.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load, version]);

  if (!view) return error ? <ErrorNote>{error}</ErrorNote> : <p className="text-muted">Opening today…</p>;

  return (
    <div className="space-y-10">
      <ProgressBar
        variant="steps"
        label={`Day ${view.day} of ${view.totalDays}`}
        valueLabel={view.day === view.totalDays ? "Last day" : `${view.totalDays - view.day} to go`}
        value={view.day}
        max={view.totalDays}
      />
      <HintsReceived view={view} />
      {/* A new day starts both forms empty. */}
      <GuessForm key={`guess ${view.day}`} view={view} onDone={load} />
      <HintForm key={`hint ${view.day}`} view={view} onDone={load} />
    </div>
  );
}

function HintsReceived({ view }: { view: HulaView }) {
  const hints = [...view.hintsReceived].reverse();
  const gotToday = hints.some((h) => h.day === view.day);
  return (
    <section aria-labelledby="hints-heading">
      <h2 id="hints-heading" className="text-2xl font-bold">
        Hints from your Santa
      </h2>
      <ol className="mt-4 space-y-2.5">
        {!gotToday ? (
          <li className="rounded-panel border-2 border-dashed border-border-strong p-4 text-muted">
            Nothing yet today. Your Santa still has time.
          </li>
        ) : null}
        {hints.map((hint) => {
          const isToday = hint.day === view.day;
          return (
            <li
              key={hint.day}
              className={`rounded-panel rounded-bl-md p-4 ${
                isToday ? "bg-elevated ring-1 ring-inset ring-gold/50" : "bg-card"
              }`}
            >
              <p className={`text-sm ${isToday ? "text-gold" : "text-muted"}`}>
                {isToday ? "Today" : `Day ${hint.day}`}
              </p>
              {hint.hidden ? (
                <p className="mt-1 text-muted">The organizer hid this one. It gave too much away.</p>
              ) : (
                <p className={`mt-1 leading-snug break-words ${isToday ? "text-lg font-semibold" : ""}`}>
                  {hint.text}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function GuessForm({ view, onDone }: { view: HulaView; onDone: () => Promise<void> }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await api.setGuess({ playerId: picked! });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="guess-heading">
      <h2 id="guess-heading" className="text-2xl font-bold">
        Who&apos;s your Santa?
      </h2>
      {view.myGuessToday ? (
        <div className="mt-4 rounded-panel bg-card p-5">
          <p className="text-muted">Today you guessed</p>
          <p className="font-condensed text-4xl leading-none font-extrabold break-words">
            {view.myGuessToday.displayName}
          </p>
          <p className="mt-3 text-sm text-muted">
            {view.day === view.totalDays
              ? "That's your final guess. See you on Reveal Night."
              : "Locked in. You can change your mind tomorrow."}
          </p>
        </div>
      ) : (
        <>
          <p className="mt-1 text-muted">One guess a day. Your last one is what the TV shows.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {view.guessCandidates.map((p) => (
              <Chip key={p.id} selected={p.id === picked} onClick={() => setPicked(p.id)}>
                {p.displayName}
              </Chip>
            ))}
          </div>
          <div className="mt-4 space-y-3">
            <ErrorNote>{error}</ErrorNote>
            <Button size="lg" fullWidth disabled={!picked} loading={busy} onClick={send}>
              Lock in my guess
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

function HintForm({ view, onDone }: { view: HulaView; onDone: () => Promise<void> }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setBusy(true);
    setError(null);
    try {
      await api.sendHint({ text });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="send-heading" className="rounded-panel bg-card p-5">
      <h2 id="send-heading" className="text-2xl font-bold">
        Your hint to the person you drew
      </h2>
      {view.myHintToday ? (
        <>
          <p className="mt-3 leading-snug break-words">&ldquo;{view.myHintToday}&rdquo;</p>
          <p className="mt-3 text-sm text-muted">Sent for today. They see the hint, never your name.</p>
        </>
      ) : (
        <>
          <p className="mt-2 text-lg leading-snug text-gold">{view.prompt.textEn}</p>
          <TextArea
            className="mt-4"
            label="Your answer"
            hint={`One true hint a day, without your name. ${LIMITS.hintChars - text.length} characters left.`}
            maxLength={LIMITS.hintChars}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-4 space-y-3">
            <ErrorNote>{error}</ErrorNote>
            <Button size="lg" fullWidth disabled={!text.trim()} loading={busy} onClick={send}>
              Send today&apos;s hint
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
