import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

/** Night panels for the room; "paper" for what a player keeps: a monito card, a Liham. */
export type CardVariant = "default" | "elevated" | "highlight" | "inset" | "paper";
export type CardPadding = "none" | "sm" | "md" | "lg";

const variantStyles: Record<CardVariant, string> = {
  default: "bg-card text-warm rounded-panel",
  elevated: "bg-elevated text-warm rounded-panel shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)]",
  highlight: "bg-card text-warm rounded-panel ring-1 ring-inset ring-gold/65",
  inset: "bg-inset text-warm rounded-control",
  paper:
    "bunot-paper bg-paper text-ink rounded-slip shadow-[0_1px_0_var(--bunot-paper-shade),0_18px_40px_-14px_rgba(0,0,0,0.6)]",
};

const paddingStyles: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: CardVariant;
  padding?: CardPadding;
};

export function Card({
  variant = "default",
  padding = "md",
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn("min-w-0", variantStyles[variant], paddingStyles[padding], className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn("font-display text-lg font-bold leading-snug", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed text-muted [.bunot-paper_&]:text-ink-soft", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-5 flex flex-wrap items-center gap-3", className)} {...props} />;
}
