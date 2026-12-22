"use client";

import { useState } from "react";
import { Button, NameGrid, PinPad } from "@/components/ui";
import { api } from "@/lib/api-client";
import type { Me, PlayerSummary, RoomSummary } from "@/lib/contract";
import { formatLocalDate, formatPhp } from "../lib/format";
import { PinSetup } from "./PinSetup";
import { errorText } from "./useRoom";

export function JoinScreen({ room, onIn }: { room: RoomSummary; onIn: (me: Me) => void }) {
  const [player, setPlayer] = useState<PlayerSummary | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(value: string) {
    if (!player) return;
    setBusy(true);
    setError(null);
    try {
      onIn(await api.login(room.code, { playerId: player.id, pin: value }));
    } catch (e) {
      setError(errorText(e));
      setPin("");
      setBusy(false);
    }
  }

  if (player) {
    return (
      <div>
        <h1 className="text-center font-condensed text-5xl leading-none font-extrabold break-words">
          Hi, {player.displayName}
        </h1>
        <div className="mt-6">
          {player.hasJoined ? (
            <PinPad
              value={pin}
              onChange={setPin}
              onComplete={login}
              loading={busy}
              error={error}
              helperText="Forgot it? Ask the organizer to reset it."
            />
          ) : (
            <PinSetup onDone={login} loading={busy} error={error} />
          )}
        </div>
        <div className="mt-4 text-center">
          <Button
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setPlayer(null);
              setPin("");
              setError(null);
            }}
          >
            That&apos;s not me
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <p className="text-muted">
        {room.name}, {formatPhp(room.budgetPhp)} budget, gifts on {formatLocalDate(room.exchangeDate)}
      </p>
      <h1 className="mt-2 font-condensed text-6xl leading-[0.9] font-extrabold">Who are you?</h1>
      <p className="mt-3 text-muted">Tap your name. No account needed.</p>
      <NameGrid className="mt-6" players={room.players} onSelect={setPlayer} />
      <p className="mt-6 text-sm text-muted">Not on the list? Ask the organizer to add you.</p>
    </div>
  );
}
