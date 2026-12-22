import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "md" | "lg" | "icon";

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-gold text-gold-ink hover:bg-gold-hover active:bg-gold-active font-semibold shadow-[0_3px_0_var(--bunot-gold-active)] active:translate-y-[2px] active:shadow-[0_1px_0_var(--bunot-gold-active)]",
  secondary:
    "bg-elevated text-warm hover:bg-[#2c3d6c] font-semibold",
  ghost: "bg-transparent text-muted hover:text-warm hover:bg-card font-medium",
  danger:
    "bg-[var(--bunot-danger-solid)] text-warm hover:bg-[var(--bunot-danger-solid-hover)] font-semibold",
};

const sizeStyles: Record<ButtonSize, string> = {
  md: "min-h-[var(--bunot-touch-min)] px-5 py-2.5 text-sm rounded-full gap-2",
  lg: "min-h-[56px] px-7 py-3 text-base rounded-full gap-2.5",
  icon: "min-h-[var(--bunot-touch-min)] min-w-[var(--bunot-touch-min)] p-2 rounded-full justify-center",
};

export type ButtonStyleOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

/** Shared styling helper so `<Link>` and `<button>` share exact button treatments. */
export function buttonClasses({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonStyleOptions = {}): string {
  return cn(
    "inline-flex items-center justify-center text-center leading-snug transition-[color,background-color,transform,box-shadow] duration-100 select-none cursor-pointer",
    "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
    "disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none",
    variantStyles[variant],
    sizeStyles[size],
    fullWidth && "w-full",
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  ButtonStyleOptions & {
    loading?: boolean;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
  };

function Spinner() {
  return (
    <svg
      className="h-4 w-4 shrink-0 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
      />
    </svg>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  leftIcon,
  rightIcon,
  type = "button",
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, fullWidth, className })}
      {...props}
    >
      {loading ? <Spinner /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
