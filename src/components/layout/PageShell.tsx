import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type PageShellSize = "phone" | "standard" | "wide";

const sizeStyles: Record<PageShellSize, string> = {
  phone: "max-w-md",
  standard: "max-w-3xl",
  wide: "max-w-6xl",
};

export type PageShellProps = {
  children: ReactNode;
  size?: PageShellSize;
  className?: string;
};

export function PageShell({ children, size = "standard", className }: PageShellProps) {
  return (
    <div className={cn("mx-auto w-full px-4 py-6 sm:px-6 sm:py-8", sizeStyles[size], className)}>
      {children}
    </div>
  );
}
