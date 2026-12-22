import type { Wish } from "@/lib/contract";
import { cn } from "../lib/cn";
import { Button } from "./Button";

export type WishlistItemProps = {
  wish: Wish;
  editable?: boolean;
  onEdit?: (wish: Wish) => void;
  onRemove?: (wish: Wish) => void;
  className?: string;
};

export function WishlistItem({
  wish,
  editable = false,
  onEdit,
  onRemove,
  className,
}: WishlistItemProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border-subtle bg-inset p-3.5 sm:p-4 flex items-start gap-3 min-w-0",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="shrink-0 mt-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-gold text-gold-ink font-display text-sm font-extrabold tabular-nums"
      >
        {wish.position}
      </span>

      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-warm break-words">{wish.title}</p>
        {wish.note ? (
          <p className="mt-1 text-sm leading-relaxed text-muted break-words">{wish.note}</p>
        ) : null}

        {(wish.url || editable) ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {wish.url ? (
              <a
                href={wish.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--bunot-border-gold)] bg-[var(--bunot-gold-soft)] px-3 text-xs font-semibold text-[var(--bunot-gold-soft-text)] hover:bg-[#42341F] transition-colors"
              >
                <span>View link</span>
                <span aria-hidden="true">↗</span>
              </a>
            ) : null}

            {editable ? (
              <>
                <Button
                  variant="secondary"
                  size="md"
                  className="px-3 text-xs"
                  onClick={() => onEdit?.(wish)}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="md"
                  className="px-3 text-xs text-[var(--bunot-danger-text)] hover:bg-[var(--bunot-danger-bg)] hover:text-[var(--bunot-danger-text)]"
                  onClick={() => onRemove?.(wish)}
                >
                  Remove
                </Button>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export type WishlistEmptyProps = {
  playerName?: string;
  compact?: boolean;
  className?: string;
};

export function WishlistEmpty({
  playerName,
  compact = false,
  className,
}: WishlistEmptyProps) {
  return (
    <div
      className={cn(
        "rounded-xl border border-dashed border-border-strong bg-inset/70 text-center",
        compact ? "p-4" : "p-6",
        className,
      )}
    >
      <p className="font-display text-sm font-bold text-warm">No wishes yet</p>
      <p className="mt-1 text-sm text-muted">
        {playerName
          ? `${playerName} hasn't added any wishes yet — surprise them!`
          : "No wishes added yet — feel free to pick a thoughtful surprise!"}
      </p>
    </div>
  );
}
