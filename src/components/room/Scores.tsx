"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import type { Leaderboard, PlayerRef } from "@/lib/contract";
import { cn } from "../lib/cn";

/** Refetches whenever `version` changes. Null until the first reply. */
export function useLeaderboard(code: string, version: number | string) {
  const [board, setBoard] = useState<Leaderboard | null>(null);
  useEffect(() => {
    let current = true;
    api.getLeaderboard(code).then(
      (next) => current && setBoard(next),
      () => {}, // The next refresh tries again.
    );
    return () => {
      current = false;
    };
  }, [code, version]);
  return board;
}

const list = (players: PlayerRef[]) =>
  players.length === 0
    ? "No one this year"
    : players.length > 4
      ? `${players.slice(0, 3).map((p) => p.displayName).join(", ")} and ${players.length - 3} more`
      : players.map((p) => p.displayName).join(", ");

export function Awards({ awards, large }: { awards: NonNullable<Leaderboard["awards"]>; large?: boolean }) {
  const rows = [
    ["Best Detective", "Guessed their Santa earliest", awards.bestDetective],
    ["Ninja Santa", "Fooled their person the most", awards.ninjaSanta],
    ["Consistent Santa", "Sent a hint every single day", awards.consistentSanta],
  ] as const;
  return (
    <dl className={cn("grid gap-3", large && "gap-5")}>
      {rows.map(([title, why, winners]) => (
        <div key={title} className="rounded-slip bg-paper p-5 text-ink">
          <dt className={cn("text-ink-soft", large ? "text-xl" : "text-sm")}>
            <span className="font-semibold text-ink-berry">{title}.</span> {why}
          </dt>
          <dd
            className={cn(
              "mt-1 font-condensed leading-none font-extrabold break-words",
              large ? "text-5xl" : "text-3xl",
            )}
          >
            {list(winners)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ScoreList({ board, max }: { board: Leaderboard; max?: number }) {
  const entries = board.entries.slice(0, max);
  return (
    <ol className="divide-y divide-border-subtle">
      {entries.map((e) => {
        // Ties share a place.
        const place = board.entries.findIndex((x) => x.total === e.total) + 1;
        return (
          <li key={e.player.id} className="flex items-baseline gap-4 py-3">
            <span className="w-6 shrink-0 text-right text-muted tabular-nums">{place}</span>
            <span className="min-w-0 flex-1 font-semibold break-words">{e.player.displayName}</span>
            <span className="font-display text-xl font-bold text-gold tabular-nums">{e.total}</span>
          </li>
        );
      })}
    </ol>
  );
}
