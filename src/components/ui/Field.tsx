"use client";

import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  type ChangeEvent,
  type ComponentProps,
  type ReactNode,
} from "react";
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

/**
 * On a slow phone a form can be filled in before its code arrives. The words stay on the screen, but
 * nobody was listening, so the next change would wipe them. This passes them on.
 */
function useCatchUp<T extends HTMLElement>(catchUp: (field: T) => void) {
  const ref = useRef<T>(null);
  const onStart = useEffectEvent(catchUp);
  useEffect(() => {
    if (ref.current) onStart(ref.current);
  }, []);
  return ref;
}

export function TextField({ label, hint, className, ...props }: FieldProps & ComponentProps<"input">) {
  const id = useId();
  const ref = useCatchUp<HTMLInputElement>((target) => {
    if (props.value === undefined || target.value === String(props.value)) return;
    props.onChange?.({ target, currentTarget: target } as ChangeEvent<HTMLInputElement, HTMLInputElement>);
  });
  return (
    <Frame {...{ id, label, hint, className }}>
      <input id={id} autoComplete="off" className={cn(control, "min-h-[52px]")} {...props} ref={ref} />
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

/** An on/off rule. `children` are its settings, shown only while it is on. */
export function Toggle(props: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  children?: ReactNode;
}) {
  const id = useId();
  const ref = useCatchUp<HTMLInputElement>(({ checked }) => {
    if (checked !== props.checked) props.onChange(checked);
  });
  return (
    <div className="rounded-control bg-card p-4">
      <label className="flex cursor-pointer items-center gap-4">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{props.label}</span>
          <span id={id} className="mt-0.5 block text-sm text-muted">
            {props.hint}
          </span>
        </span>
        <input
          ref={ref}
          type="checkbox"
          role="switch"
          aria-label={props.label}
          aria-describedby={id}
          checked={props.checked}
          onChange={(e) => props.onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-8 w-14 shrink-0 rounded-full border border-border-strong bg-inset transition-colors duration-150 peer-checked:border-berry peer-checked:bg-berry peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold after:absolute after:top-1 after:left-1 after:h-[22px] after:w-[22px] after:rounded-full after:bg-paper after:transition-transform after:duration-150 peer-checked:after:translate-x-6"
        />
      </label>
      {props.checked && props.children ? <div className="mt-4">{props.children}</div> : null}
    </div>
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
