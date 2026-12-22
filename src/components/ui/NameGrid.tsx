"use client";

import type { PlayerSummary } from "@/lib/contract";
import { cn } from "../lib/cn";
import { getInitials } from "../lib/format";
import { useElderMode } from "../providers/ElderModeProvider";

export type NameGridProps = {
  players: PlayerSummary[];
  selectedId?: string | null;
  onSelect?: (player: PlayerSummary) => void;
  showJoinStatus?: boolean;
  disabledIds?: ReadonlySet<string>;
  ariaLabel?: string;
  className?: string;
};

/** One line of plain words instead of a row of badges. */
function describe(player: PlayerSummary, showJoinStatus: boolean) {
  const parts = [player.isOrganizer && "Organizer", player.isKid && "Kid"];
  if (showJoinStatus && !player.hasJoined) parts.push("Not joined yet");
  return parts.filter(Boolean).join(", ");
}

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
      className={cn("grid gap-2", isElder ? "grid-cols-1" : "grid-cols-2 sm:grid-cols-3", className)}
    >
      {players.map((player) => {
        const isSelected = player.id === selectedId;
        const isDisabled = disabledIds?.has(player.id) ?? false;
        const joined = player.hasJoined || !showJoinStatus;
        const meta = describe(player, showJoinStatus);

        return (
          <button
            key={player.id}
            type="button"
            disabled={isDisabled}
            aria-pressed={isSelected}
            onClick={() => onSelect?.(player)}
            className={cn(
              "flex min-h-[64px] w-full min-w-0 items-center gap-3 rounded-control p-3 text-left transition-colors duration-100 cursor-pointer",
              "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
              "disabled:opacity-50 disabled:cursor-not-allowed",
              isSelected ? "bg-paper text-ink" : "bg-elevated text-warm hover:bg-elevated-hover",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold",
                isSelected
                  ? "bg-ink text-paper"
                  : joined
                    ? "bg-gold text-gold-ink"
                    : "border-2 border-dashed border-border-strong text-muted",
              )}
            >
              {getInitials(player.displayName)}
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="break-words text-[15px] font-semibold leading-snug">
                {player.displayName}
              </span>
              {meta ? (
                <span className={cn("mt-0.5 text-xs", isSelected ? "text-ink-soft" : "text-muted")}>
                  {meta}
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
