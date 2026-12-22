import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export type ChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  locked?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
};

export function Chip({
  selected = false,
  locked = false,
  leading,
  trailing,
  type = "button",
  className,
  children,
  ...props
}: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        "inline-flex items-center justify-center gap-2 min-h-[var(--bunot-touch-min)] rounded-full px-4 py-2 text-sm leading-tight transition-colors duration-150 cursor-pointer",
        "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
        "disabled:opacity-55 disabled:cursor-not-allowed",
        selected
          ? "bg-gold text-gold-ink border border-gold font-semibold"
          : "bg-inset text-warm border border-border-subtle hover:border-gold/60 hover:bg-elevated font-medium",
        locked && selected && "ring-2 ring-gold/40 ring-offset-2 ring-offset-card",
        className,
      )}
      {...props}
    >
      {leading}
      <span className="break-words text-left">{children}</span>
      {locked ? (
        <span aria-hidden="true" className="text-xs font-bold">
          ✓
        </span>
      ) : (
        trailing
      )}
    </button>
  );
}

export type BadgeTone = "gold" | "navy" | "success" | "danger" | "info";
export type BadgeSize = "sm" | "md";

const badgeToneStyles: Record<BadgeTone, string> = {
  gold: "bg-[var(--bunot-gold-soft)] text-[var(--bunot-gold-soft-text)] border-[var(--bunot-border-gold)]",
  navy: "bg-inset text-muted border-border-subtle",
  success:
    "bg-[var(--bunot-success-bg)] text-[var(--bunot-success-text)] border-[var(--bunot-success-border)]",
  danger:
    "bg-[var(--bunot-danger-bg)] text-[var(--bunot-danger-text)] border-[var(--bunot-danger-border)]",
  info: "bg-[var(--bunot-info-bg)] text-[var(--bunot-info-text)] border-[var(--bunot-info-border)]",
};

const badgeSizeStyles: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px] leading-tight",
  md: "px-2.5 py-1 text-xs leading-tight",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  size?: BadgeSize;
};

export function Badge({
  tone = "navy",
  size = "md",
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border font-semibold whitespace-normal break-words",
        badgeToneStyles[tone],
        badgeSizeStyles[size],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
