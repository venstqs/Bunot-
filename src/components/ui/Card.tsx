import type { HTMLAttributes } from "react";
import { cn } from "../lib/cn";

export type CardVariant = "default" | "elevated" | "highlight" | "inset";
export type CardPadding = "none" | "sm" | "md" | "lg";

const variantStyles: Record<CardVariant, string> = {
  default: "bg-card border border-border-subtle rounded-2xl",
  elevated: "bg-elevated border border-border-strong rounded-2xl shadow-lg shadow-black/25",
  highlight:
    "bg-card border-2 border-gold/70 rounded-2xl shadow-[0_0_0_1px_rgba(244,183,64,0.18),0_12px_32px_rgba(0,0,0,0.3)]",
  inset: "bg-inset border border-border-subtle/80 rounded-xl",
};

const paddingStyles: Record<CardPadding, string> = {
  none: "",
  sm: "p-3.5",
  md: "p-5",
  lg: "p-6 sm:p-7",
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
      className={cn("font-display text-lg font-bold leading-snug text-warm", className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed text-muted", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-5 flex flex-wrap items-center gap-3", className)} {...props} />;
}
