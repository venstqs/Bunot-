"use client";

import { useCallback, type KeyboardEvent, type ReactNode } from "react";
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
  loadingText?: string;
  className?: string;
};

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

const keyBase =
  "flex aspect-square min-h-[76px] w-full max-w-[76px] mx-auto items-center justify-center rounded-full transition-[background-color,transform] duration-75 cursor-pointer select-none " +
  "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2 " +
  "disabled:opacity-40 disabled:cursor-not-allowed active:scale-95";

function Key(props: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  quiet?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onPress}
      className={cn(
        keyBase,
        props.quiet
          ? "text-sm font-semibold text-muted hover:text-warm"
          : "bg-elevated font-display text-2xl font-bold tabular-nums text-warm hover:bg-elevated-hover active:bg-berry active:text-on-berry",
      )}
    >
      {props.children}
    </button>
  );
}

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
  loadingText = "Checking your PIN…",
  className,
}: PinPadProps) {
  const isLocked = disabled || loading;

  const appendDigit = useCallback(
    (digit: string) => {
      if (isLocked || value.length >= length) return;
      const next = `${value}${digit}`.slice(0, length);
      onChange(next);
      if (next.length === length) onComplete?.(next);
    },
    [isLocked, length, onChange, onComplete, value],
  );

  const removeDigit = useCallback(() => {
    if (!isLocked && value.length > 0) onChange(value.slice(0, -1));
  }, [isLocked, onChange, value]);

  const clearDigits = useCallback(() => {
    if (!isLocked && value.length > 0) onChange("");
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
    // The pad itself takes focus, so a physical keyboard works without clicking a key first.
    <div
      role="group"
      aria-label={`${label}. ${value.length} of ${length} digits entered.`}
      tabIndex={isLocked ? -1 : 0}
      onKeyDown={handleKeyDown}
      className={cn(
        "mx-auto w-full max-w-[300px] select-none rounded-panel p-2 outline-none",
        "focus-visible:ring-2 focus-visible:ring-gold/60",
        className,
      )}
    >
      <div className="mb-5 text-center">
        <p className="font-display text-lg font-bold text-warm">{label}</p>
        {helperText ? <p className="mt-1 text-sm text-muted">{helperText}</p> : null}
      </div>

      <div
        aria-hidden="true"
        className={cn(
          "mb-3 flex items-center justify-center gap-4",
          error && "motion-safe:animate-[bunot-shake_0.35s_ease-in-out]",
        )}
      >
        {Array.from({ length }, (_, index) => {
          const filled = index < value.length;
          return (
            <span
              key={index}
              className={cn(
                "h-4 w-4 rounded-full transition-[background-color,transform] duration-100",
                error
                  ? "bg-[var(--bunot-danger-solid)]"
                  : filled
                    ? "scale-110 bg-gold"
                    : "bg-transparent ring-2 ring-inset ring-border-strong",
              )}
            />
          );
        })}
      </div>

      <div className="mb-4 min-h-[1.5rem] text-center">
        {error ? (
          <p role="alert" className="text-sm font-medium text-[var(--bunot-danger-text)]">
            {error}
          </p>
        ) : loading ? (
          <p className="text-sm text-muted">{loadingText}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-x-4 gap-y-3">
        {DIGITS.map((digit) => (
          <Key key={digit} label={`Digit ${digit}`} disabled={isLocked} onPress={() => appendDigit(digit)}>
            {digit}
          </Key>
        ))}
        <Key label="Clear PIN" quiet disabled={isLocked || value.length === 0} onPress={clearDigits}>
          Clear
        </Key>
        <Key label="Digit 0" disabled={isLocked} onPress={() => appendDigit("0")}>
          0
        </Key>
        <Key label="Delete last digit" quiet disabled={isLocked || value.length === 0} onPress={removeDigit}>
          <svg width="26" height="20" viewBox="0 0 26 20" fill="none" aria-hidden="true">
            <path
              d="M8 1h15a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8L1 10l7-9Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="m12 6 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </Key>
      </div>
    </div>
  );
}
