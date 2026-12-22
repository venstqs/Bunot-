"use client";

import { useState } from "react";
import { Button, type ButtonVariant } from "@/components/ui";

/** Copies a link on this site. `share` opens the phone's own share sheet when it has one. */
export function CopyButton({
  path,
  label,
  share,
  variant = "secondary",
  fullWidth,
}: {
  path: string;
  label: string;
  share?: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
}) {
  const [done, setDone] = useState<"copied" | "failed" | null>(null);

  async function run() {
    const url = `${window.location.origin}${path}`;
    if (share && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Bunot!", text: share, url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    const text = share ? `${share} ${url}` : url;
    const ok = await navigator.clipboard?.writeText(text).then(
      () => true,
      () => false,
    );
    setDone(ok ? "copied" : "failed");
    if (!ok) window.prompt("Copy this link:", url);
    window.setTimeout(() => setDone(null), 2500);
  }

  return (
    <Button variant={variant} size={fullWidth ? "lg" : "md"} fullWidth={fullWidth ?? false} onClick={run}>
      <span aria-live="polite">{done === "copied" ? "Link copied" : label}</span>
    </Button>
  );
}
