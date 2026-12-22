import { cn } from "../lib/cn";

export type ProgressBarVariant = "bar" | "steps";

export type ProgressBarProps = {
  value: number;
  max: number;
  label: string;
  valueLabel?: string;
  variant?: ProgressBarVariant;
  className?: string;
};

export function ProgressBar({
  value,
  max,
  label,
  valueLabel,
  variant = "bar",
  className,
}: ProgressBarProps) {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, value));
  const percent = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("w-full min-w-0", className)}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-warm">{label}</span>
        <span className="text-xs font-semibold tabular-nums text-muted">
          {valueLabel ?? `${clamped} of ${safeMax}`}
        </span>
      </div>

      {variant === "steps" ? (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={safeMax}
          aria-valuenow={clamped}
          className="flex gap-1.5"
        >
          {Array.from({ length: safeMax }, (_, index) => {
            const active = index < clamped;
            return (
              <span
                key={index}
                className={cn(
                  "h-3 flex-1 rounded-full border transition-colors duration-200",
                  active
                    ? "border-gold bg-gold"
                    : "border-border-subtle bg-inset",
                )}
              />
            );
          })}
        </div>
      ) : (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={safeMax}
          aria-valuenow={clamped}
          className="h-3 w-full overflow-hidden rounded-full border border-border-subtle bg-inset"
        >
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-300 ease-out"
            style={{ width: `${percent}%` }}
          />
        </div>
      )}
    </div>
  );
}
