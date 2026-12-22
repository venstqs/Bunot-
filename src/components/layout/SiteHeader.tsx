"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "../lib/cn";
import { useElderMode } from "../providers/ElderModeProvider";

function ParolMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="24" cy="24" r="18" stroke="#F4B740" strokeWidth="1.5" strokeOpacity="0.45" />
      <path
        d="M24 3L28 15.5L40 9.5L31.5 19.5L45 24L31.5 28.5L40 38.5L28 32.5L24 45L20 32.5L8 38.5L16.5 28.5L3 24L16.5 19.5L8 9.5L20 15.5L24 3Z"
        fill="#F4B740"
      />
      <path
        d="M24 11L26.8 19.2L35 24L26.8 28.8L24 37L21.2 28.8L13 24L21.2 19.2L24 11Z"
        fill="#FFF8EC"
      />
      <circle cx="24" cy="24" r="3.5" fill="#101A33" />
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const { isElder, toggleElder } = useElderMode();
  const onGallery = pathname === "/gallery";

  return (
    <header className="sticky top-0 z-40 border-b border-border-subtle/70 bg-ground/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <Link
          href="/"
          className="inline-flex min-h-[var(--bunot-touch-min)] items-center gap-2 rounded-xl pr-2 focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2"
        >
          <ParolMark />
          <span className="font-display text-xl font-extrabold tracking-tight text-warm">
            Bunot<span className="text-gold">!</span>
          </span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-2">
          {!isElder ? (
            <Link
              href="/gallery"
              aria-current={onGallery ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[var(--bunot-touch-min)] items-center rounded-xl border px-3 text-sm font-medium transition-colors whitespace-nowrap",
                "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
                onGallery
                  ? "border-gold/70 bg-elevated text-warm"
                  : "border-transparent text-muted hover:bg-elevated/70 hover:text-warm",
              )}
            >
              Gallery
            </Link>
          ) : null}

          <button
            type="button"
            aria-pressed={isElder}
            onClick={toggleElder}
            className={cn(
              "inline-flex min-h-[var(--bunot-touch-min)] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer",
              "focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2",
              isElder
                ? "border-gold bg-gold text-gold-ink"
                : "border-border-subtle bg-inset text-warm hover:border-gold/60 hover:bg-elevated",
            )}
          >
            <span aria-hidden="true" className="font-display text-sm font-extrabold">
              Aa
            </span>
            <span>{isElder ? "Big text: ON" : "Big text"}</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
