"use client";

import { useCallback, type KeyboardEvent } from "react";
import { cn } from "../lib/cn";

export type PinPadProps = {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (pin: string) => void;
  length?: number;
  label?: string;
  helperText?: string;
  error?: string | null;
  disabled?: boolean;
  loading?: boolean;
  className?: string;
};

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

export function PinPad({
  value,
  onChange,
  onComplete,
  length = 4,
  label = "Enter your 4-digit PIN",
  helperText,
  error = null,
  disabled = false,
  loading = false,
  className,
}: PinPadProps) {
  const isLocked = disabled || loading;

  const appendDigit = useCallback(
    (digit: string) => {
      if (isLocked || value.length >= length) return;
      const next = `${value}${digit}`.slice(0, length);
      onChange(next);
      if (next.length === length) {
        onComplete?.(next);
      }
    },
    [isLocked, length, onChange, onComplete, value],
  );

  const removeDigit = useCallback(() => {
    if (isLocked || value.length === 0) return;
    onChange(value.slice(0, -1));
  }, [isLocked, onChange, value]);

  const clearDigits = useCallback(() => {
    if (isLocked || value.length === 0) return;
    onChange("");
  }, [isLocked, onChange, value]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isLocked) return;
    if (/^\d$/.test(event.key)) {
      event.preventDefault();
      appendDigit(event.key);
    } else if (event.key === "Backspace") {
      event.preventDefault();
      removeDigit();
    } else if (event.key === "Escape") {
      event.preventDefault();
      clearDigits();
    }
  };

  return (
    <div
      className={cn("w-full max-w-[280px] mx-auto select-none", className)}
      onKeyDown={handleKeyDown}
    >
      <div className="text-center mb-4">
        <p className="font-display text-base font-bold text-warm">{label}</p>
        {helperText ? <p className="mt-1 text-sm text-muted">{helperText}</p> : null}
      </div>

      {/* Visual digit slots */}
      <div
        role="group"
        aria-label={`${value.length} of ${length} digits entered`}
        className={cn(
          "flex items-center justify-center gap-3 mb-4",
          error && "motion-safe:animate-[bunot-shake_0.35s_ease-in-out]",
        )}
      >
        {Array.from({ length }, (_, index) => {
          const filled = index < value.length;
          return (
            <div
              key={index}
              aria-hidden="true"
              className={cn(
                "flex h-14 w-12 items-center justify-center rounded-xl border-2 transition-colors duration-150",
                error
                  ? "border-[var(--bunot-danger-solid)] bg-[var(--bunot-danger-bg)]"
                  : filled
                    ? "border-gold bg-elevated"
                    : "border-border-subtle bg-inset",
              )}
            >
              <span
                className={cn(
                  "h-3.5 w-3.5 rounded-full transition-transform duration-150",
                  filled ? "bg-gold scale-100" : "bg-transparent scale-0",
                )}
              />
            </div>
          );
        })}
      </div>

      {/* Error message */}
      <div className="min-h-[1.5rem] mb-3 text-center">
        {error ? (
          <p
            role="alert"
            className="text-sm font-medium text-[var(--bunot-danger-text)]"
          >
            {error}
          </p>
        ) : loading ? (
          <p className="text-sm text-muted">Checking PIN…</p>
        ) : null}
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-2.5">
        {KEYS.map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={isLocked}
            onClick={() => appendDigit(digit)}
            aria-label={`Digit ${digit}`}
            className={cn(
              "min-h-[52px] [[data-elder=true]_&]:min-h-[58px] rounded-xl border border-border-subtle bg-elevated text-warm",
              "font-display text-xl font-bold tabular-nums transition-colors duration-100 cursor-pointer",
              "hover:border-gold/70 hover:bg-[#2B3D6E] active:bg-gold active:text-gold-ink",
              "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
              "disabled:opacity-45 disabled:cursor-not-allowed",
            )}
          >
            {digit}
          </button>
        ))}

        <button
          type="button"
          disabled={isLocked || value.length === 0}
          onClick={clearDigits}
          aria-label="Clear PIN"
          className={cn(
            "min-h-[52px] [[data-elder=true]_&]:min-h-[58px] rounded-xl border border-border-subtle bg-inset text-muted",
            "text-xs font-semibold uppercase tracking-wide transition-colors duration-100 cursor-pointer",
            "hover:text-warm hover:border-border-strong active:bg-elevated",
            "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
            "disabled:opacity-40 disabled:cursor-not-allowed",
          )}
        >
          Clear
        </button>

        <button
          type="button"
          disabled={isLocked}
          onClick={() => appendDigit("0")}
          aria-label="Digit 0"
          className={cn(
            "min-h-[52px] [[data-elder=true]_&]:min-h-[58px] rounded-xl border border-border-subtle bg-elevated text-warm",
            "font-display text-xl font-bold tabular-nums transition-colors duration-100 cursor-pointer",
            "hover:border-gold/70 hover:bg-[#2B3D6E] active:bg-gold active:text-gold-ink",
            "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
            "disabled:opacity-45 disabled:cursor-not-allowed",
          )}
        >
          0
        </button>

        <button
          type="button"
          disabled={isLocked || value.length === 0}
          onClick={removeDigit}
          aria-label="Backspace"
          className={cn(
            "min-h-[52px] [[data-elder=true]_&]:min-h-[58px] rounded-xl border border-border-subtle bg-inset text-muted",
            "text-lg font-bold transition-colors duration-100 cursor-pointer",
            "hover:text-warm hover:border-border-strong active:bg-elevated",
            "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
            "disabled:opacity-40 disabled:cursor-not-allowed",
          )}
        >
          ⌫
        </button>
      </div>
    </div>
  );
}
