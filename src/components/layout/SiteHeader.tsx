"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "../lib/cn";
import { useElderMode } from "../providers/ElderModeProvider";

function ParolMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M24 3L28 15.5L40 9.5L31.5 19.5L45 24L31.5 28.5L40 38.5L28 32.5L24 45L20 32.5L8 38.5L16.5 28.5L3 24L16.5 19.5L8 9.5L20 15.5L24 3Z"
        fill="#F4B740"
      />
      <path d="M24 11L26.8 19.2L35 24L26.8 28.8L24 37L21.2 28.8L13 24L21.2 19.2L24 11Z" fill="#FFF8EC" />
      <circle cx="24" cy="24" r="3.5" fill="#101A33" />
    </svg>
  );
}

const control =
  "inline-flex min-h-[var(--bunot-touch-min)] items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2";

export function SiteHeader() {
  const pathname = usePathname();
  const { isElder, toggleElder } = useElderMode();
  const onGallery = pathname === "/gallery";

  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-5 pt-3 sm:px-8">
      <Link href="/" className={cn(control, "-ml-3.5 gap-2")}>
        <ParolMark />
        <span className="font-display text-xl font-extrabold tracking-tight text-warm">Bunot!</span>
      </Link>

      <nav aria-label="Main navigation" className="flex items-center gap-1">
        {!isElder ? (
          <Link
            href="/gallery"
            aria-current={onGallery ? "page" : undefined}
            className={cn(control, onGallery ? "text-warm" : "text-muted hover:text-warm")}
          >
            Gallery
          </Link>
        ) : null}
        <button
          type="button"
          aria-pressed={isElder}
          onClick={toggleElder}
          className={cn(
            control,
            "gap-1.5",
            isElder ? "bg-gold font-semibold text-gold-ink" : "bg-card text-warm hover:bg-elevated",
          )}
        >
          <span aria-hidden="true" className="font-display font-extrabold">
            Aa
          </span>
          Big text
        </button>
      </nav>
    </header>
  );
}
