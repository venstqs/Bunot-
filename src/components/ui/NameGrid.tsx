"use client";

import type { PlayerSummary } from "@/lib/contract";
import { cn } from "../lib/cn";
import { getInitials } from "../lib/format";
import { useElderMode } from "../providers/ElderModeProvider";
import { Badge } from "./Chip";

export type NameGridProps = {
  players: PlayerSummary[];
  selectedId?: string | null;
  onSelect?: (player: PlayerSummary) => void;
  showJoinStatus?: boolean;
  disabledIds?: ReadonlySet<string>;
  ariaLabel?: string;
  className?: string;
};

export function NameGrid({
  players,
  selectedId = null,
  onSelect,
  showJoinStatus = true,
  disabledIds,
  ariaLabel = "Players in this room",
  className,
}: NameGridProps) {
  const { isElder } = useElderMode();

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "grid gap-2.5",
        isElder ? "grid-cols-1 gap-3" : "grid-cols-2 sm:grid-cols-3",
        className,
      )}
    >
      {players.map((player) => {
        const isSelected = player.id === selectedId;
        const isDisabled = disabledIds?.has(player.id) ?? false;

        return (
          <button
            key={player.id}
            type="button"
            disabled={isDisabled}
            aria-pressed={isSelected}
            onClick={() => onSelect?.(player)}
            className={cn(
              "min-h-[60px] w-full min-w-0 rounded-xl border p-3 text-left flex items-start gap-2.5 transition-colors duration-150 cursor-pointer",
              "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              isSelected
                ? "bg-elevated border-2 border-gold shadow-[0_0_0_1px_rgba(244,183,64,0.2)]"
                : "bg-inset border-border-subtle hover:border-gold/60 hover:bg-elevated",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "shrink-0 flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold",
                isSelected
                  ? "bg-gold text-gold-ink"
                  : player.hasJoined
                    ? "bg-card text-warm border border-border-strong"
                    : "bg-card text-muted border border-border-subtle",
              )}
            >
              {getInitials(player.displayName)}
            </span>

            <span className="min-w-0 flex-1 flex flex-col">
              <span className="text-sm font-semibold leading-snug text-warm break-words">
                {player.displayName}
              </span>
              <span className="mt-1.5 flex flex-wrap items-center gap-1">
                {player.isOrganizer ? (
                  <Badge tone="gold" size="sm">
                    Host
                  </Badge>
                ) : null}
                {player.isKid ? (
                  <Badge tone="info" size="sm">
                    Kid
                  </Badge>
                ) : null}
                {showJoinStatus ? (
                  <Badge tone={player.hasJoined ? "success" : "navy"} size="sm">
                    {player.hasJoined ? "Joined" : "Not yet"}
                  </Badge>
                ) : null}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
