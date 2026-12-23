"use client";

import { useState } from "react";
import { Button, NameGrid, PinPad } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { Me, PlayerSummary, RoomSummary } from "@/lib/contract";
import { roomLine } from "../lib/format";
import { PinSetup } from "./PinSetup";
import { errorText } from "./useRoom";

/** The PIN for one name: typed, or chosen the first time. */
export function PinEntry(props: {
  code: string;
  player: PlayerSummary;
  onIn: (me: Me) => void;
  onBack: () => void;
  /** What to do when a grown-up plays for this kid, who then has no PIN. */
  kidNote: string;
}) {
  const { player } = props;
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(value: string) {
    setBusy(true);
    setError(null);
    try {
      props.onIn(await api.login(props.code, { playerId: player.id, pin: value }));
    } catch (e) {
      setError(errorText(e));
      setPin("");
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-center font-condensed text-5xl leading-none font-extrabold break-words">
        Hi, {player.displayName}
      </h1>
      {player.isKid ? (
        <p className="mt-4 text-center text-muted">
          Does a grown-up play for {player.displayName}? {props.kidNote}
        </p>
      ) : null}
      <div className="mt-6">
        {player.hasJoined ? (
          <PinPad
            value={pin}
            onChange={setPin}
            onComplete={login}
            loading={busy}
            error={error}
            helperText={
              player.isOrganizer
                ? "Forgot it? On a phone where you're still logged in, open Organize the room and choose a new one."
                : "Forgot it? Ask the organizer to reset it."
            }
          />
        ) : (
          <PinSetup onDone={login} loading={busy} error={error} />
        )}
      </div>
      <div className="mt-4 text-center">
        <Button variant="ghost" disabled={busy} onClick={props.onBack}>
          That&apos;s not me
        </Button>
      </div>
    </div>
  );
}

export function JoinScreen({ room, onIn }: { room: RoomSummary; onIn: (me: Me) => void }) {
  const [player, setPlayer] = useState<PlayerSummary | null>(null);
  if (player) {
    return (
      <PinEntry
        code={room.code}
        player={player}
        onIn={onIn}
        onBack={() => setPlayer(null)}
        kidNote="They log in with their own name, then switch."
      />
    );
  }

  return (
    <div>
      <p className="text-muted">
        {room.name}. {roomLine(room)}.
      </p>
      <h1 className="mt-2 font-condensed text-6xl leading-[0.9] font-extrabold">Who are you?</h1>
      <p className="mt-3 text-muted">Tap your name. No account needed.</p>
      <NameGrid className="mt-6" players={room.players} onSelect={setPlayer} />
      <p className="mt-6 text-sm text-muted">Not on the list? Ask the organizer to add you.</p>
    </div>
  );
}
