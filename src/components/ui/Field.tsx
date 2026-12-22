import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../lib/cn";

/** 16px text, so iPhones do not zoom in when a field takes focus. */
const control =
  "w-full rounded-control bg-inset px-4 py-3 text-base text-warm border border-border-strong " +
  "placeholder:text-muted/70 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none " +
  "disabled:opacity-60";

type FieldProps = { label: string; hint?: ReactNode; className?: string };

function Frame({ id, label, hint, className, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0", className)}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-warm">
        {label}
      </label>
      {children}
      {hint ? <p className="mt-1.5 text-sm text-muted">{hint}</p> : null}
    </div>
  );
}

export function TextField({ label, hint, className, ...props }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, className }}>
      <input id={id} autoComplete="off" className={cn(control, "min-h-[52px]")} {...props} />
    </Frame>
  );
}

export function TextArea({ label, hint, className, ...props }: FieldProps & ComponentProps<"textarea">) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, className }}>
      <textarea id={id} rows={3} className={cn(control, "resize-y leading-relaxed")} {...props} />
    </Frame>
  );
}

export function SelectField({ label, hint, className, children, ...props }: FieldProps & ComponentProps<"select">) {
  const id = useId();
  return (
    <Frame {...{ id, label, hint, className }}>
      <select id={id} className={cn(control, "min-h-[52px] [&>option]:bg-card")} {...props}>
        {children}
      </select>
    </Frame>
  );
}

/** Announced to screen readers as soon as it appears. */
export function ErrorNote({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="rounded-control bg-[var(--bunot-danger-bg)] px-4 py-3 text-sm font-medium text-[var(--bunot-danger-text)]"
    >
      {children}
    </p>
  );
}
