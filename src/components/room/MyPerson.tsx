"use client";

import { useState } from "react";
import { Button, DrawStage, ErrorNote, SoundToggle, TextArea, useDrawShow, WishlistEmpty, WishlistItem } from "@/components/ui";
import { api } from "@/lib/api-client";
import { LIMITS, type Me, type MyMonito } from "@/lib/contract";
import { roomLine } from "../lib/format";
import { GiftChecklist } from "./GiftChecklist";
import { errorText } from "./useRoom";

/** The slip with the person you drew. Folded every time the screen opens, in case someone is looking. */
export function MyPerson({
  me,
  onSeen,
  handOver,
}: {
  me: Me;
  onSeen: () => void;
  /** On a shared phone: hiding the slip passes it on, and the letter waits for their own phone. */
  handOver?: { label: string; busy: boolean; go: () => void };
}) {
  const [monito, setMonito] = useState<MyMonito | null>(null);
  // The bowl is only for the first time; after that the slip just unfolds.
  const { phase, setPhase, play } = useDrawShow(me.hasSeenDraw ? "closed" : "bowl");
  const [busy, setBusy] = useState(false);
  const open = phase === "open";
  const [error, setError] = useState<string | null>(null);

  async function show() {
    setBusy(true);
    setError(null);
    try {
      const prepare = async () => setMonito(await api.revealMonito());
      if (phase === "bowl") {
        await play(prepare);
        onSeen();
      } else {
        await prepare();
        // Let the name render inside the closed slip before it swings open.
        requestAnimationFrame(() => requestAnimationFrame(() => setPhase("open")));
      }
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function hide() {
    setPhase("closed");
    handOver?.go();
  }

  const canWrite = !handOver && (me.room.status === "drawn" || me.room.status === "hula");

  return (
    <div>
      <div className="flex flex-col items-center">
        <DrawStage phase={phase} name={monito?.monito.displayName ?? ""} outside={me.room.name}>
          <p className="mt-3 text-sm text-ink-soft">Keep it secret until Reveal Night.</p>
          <p className="mt-2 font-semibold">
            {roomLine(me.room)}
          </p>
        </DrawStage>
        <p aria-live="polite" className="sr-only">
          {open && monito ? `You are the Secret Santa for ${monito.monito.displayName}.` : ""}
        </p>
        <Button
          variant={open && !handOver ? "secondary" : "primary"}
          size="lg"
          loading={busy || handOver?.busy}
          className="mt-6 min-w-[220px]"
          onClick={() => (open ? hide() : void show())}
        >
          {handOver?.busy
            ? "Passing it on…"
            : open
              ? (handOver?.label ?? "Hide it")
              : phase === "bowl"
              ? "Draw my slip"
              : phase === "mixing"
                ? "Mixing the bowl…"
                : phase === "picked"
                  ? "You got one…"
                  : "Show my person"}
        </Button>
        {!open ? (
          <p className="mt-3 text-center text-sm text-muted">Make sure no one is looking at your screen.</p>
        ) : null}
        {phase === "bowl" ? <SoundToggle /> : null}
        {handOver && !handOver.busy && phase === "closed" ? (
          <Button variant="ghost" className="mt-2" onClick={handOver.go}>
            Pass it on
          </Button>
        ) : null}
        <div className="mt-3 w-full">
          <ErrorNote>{error}</ErrorNote>
        </div>
      </div>

      {open && monito ? (
        <section className="mt-8">
          {me.room.wishlists ? (
            <>
              <h2 className="text-2xl font-bold break-words">What {monito.monito.displayName} would love</h2>
              <div className="mt-4 space-y-2.5">
                {monito.wishlist.length === 0 ? (
                  <WishlistEmpty playerName={monito.monito.displayName} />
                ) : (
                  monito.wishlist.map((wish) => <WishlistItem key={wish.position} wish={wish} />)
                )}
              </div>
            </>
          ) : null}
          {canWrite ? <GiftChecklist code={me.room.code} playerId={me.player.id} /> : null}
          {canWrite ? <LetterWriter saved={me.liham} name={monito.monito.displayName} onSaved={onSeen} /> : null}
        </section>
      ) : null}
    </div>
  );
}

function LetterWriter({ saved, name, onSaved }: { saved: string | null; name: string; onSaved: () => void }) {
  const [text, setText] = useState(saved ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isSaved = saved !== null && text.trim() === saved;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api.putLiham({ text });
      onSaved();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-10 first:mt-0">
      <h2 className="text-2xl font-bold break-words">Your letter to {name}</h2>
      <p className="mt-1 text-muted">
        It shows on the TV on Reveal Night, right after your name. Change it any time before then.
      </p>
      <TextArea
        className="mt-4"
        label="Letter"
        rows={7}
        maxLength={LIMITS.lihamChars}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Something you never say out loud but want them to hear."
      />
      <div className="mt-3 space-y-3">
        <ErrorNote>{error}</ErrorNote>
        <Button size="lg" fullWidth loading={busy} disabled={!text.trim() || isSaved} onClick={save}>
          {isSaved ? "Letter saved" : saved === null ? "Seal my letter" : "Save changes"}
        </Button>
      </div>
    </div>
  );
}
