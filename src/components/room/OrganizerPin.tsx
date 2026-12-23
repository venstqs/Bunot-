"use client";

import { useState } from "react";
import { Button, PinPad } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/contract";
import { PinSetup } from "./PinSetup";
import { errorText } from "./useRoom";

/*
 * Everyone who forgets their PIN can ask the organizer for a reset. Nobody can do that for the
 * organizer, so these screens make sure they never sign out with a PIN they don't know.
 */

/** The organizer, when this phone is theirs. They may be playing as their kid right now. */
export const organizerOn = (me: Me) =>
  me.room.players.find(
    (p) => p.isOrganizer && (p.id === me.player.id || me.canPlayAs.some((other) => other.id === p.id)),
  );

/** A new PIN for the organizer. This phone stays logged in; their other ones need the new PIN. */
export function NewOrganizerPin({ code, onDone }: { code: string; onDone: () => Promise<void> | void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(myPin: string) {
    setBusy(true);
    setError(null);
    try {
      await api.updateRoom(code, { myPin });
      await onDone();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return <PinSetup onDone={(pin) => void save(pin)} loading={busy} error={error} />;
}

/** Before Party Mode signs the organizer out: type the PIN that gets them back in, or choose one. */
export function ProveOrganizerPin(props: {
  code: string;
  organizerId: string;
  onReady: () => Promise<void>;
  onBack: () => void;
}) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);

  async function check(value: string) {
    setBusy(true);
    setError(null);
    try {
      await api.login(props.code, { playerId: props.organizerId, pin: value });
      await props.onReady();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setPin("");
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="font-condensed text-6xl leading-[0.9] font-extrabold">Your PIN first</h1>
      <p className="mt-4 mb-6 leading-relaxed text-muted">
        It gets you back in when the phone has gone around. Nobody can reset the organizer&apos;s PIN, so
        make sure you know it.
      </p>
      {forgot ? (
        <NewOrganizerPin code={props.code} onDone={props.onReady} />
      ) : (
        <PinPad value={pin} onChange={setPin} onComplete={(value) => void check(value)} loading={busy} error={error} />
      )}
      <div className="mt-4 flex flex-col items-center gap-1">
        {!forgot ? (
          <Button variant="ghost" disabled={busy} onClick={() => setForgot(true)}>
            I forgot it
          </Button>
        ) : null}
        <Button variant="ghost" disabled={busy} onClick={props.onBack}>
          Not now
        </Button>
      </div>
    </div>
  );
}
