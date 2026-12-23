"use client";

import Link from "next/link";
import { cn } from "../lib/cn";
import { useElderMode } from "../providers/ElderModeProvider";

function ParolMark() {
  return (
    <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M24 3L28 15.5L40 9.5L31.5 19.5L45 24L31.5 28.5L40 38.5L28 32.5L24 45L20 32.5L8 38.5L16.5 28.5L3 24L16.5 19.5L8 9.5L20 15.5L24 3Z"
        fill="#F2C14E"
      />
      <path d="M24 11L26.8 19.2L35 24L26.8 28.8L24 37L21.2 28.8L13 24L21.2 19.2L24 11Z" fill="#FBF7EF" />
      <circle cx="24" cy="24" r="3.5" fill="#0E2619" />
    </svg>
  );
}

const control =
  "inline-flex min-h-[var(--bunot-touch-min)] items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-gold focus-visible:outline-offset-2";

const BULBS = ["#D42F3F", "#F2C14E", "#FBF7EF", "#5CC489", "#D42F3F", "#F2C14E", "#FBF7EF", "#5CC489"];

/** One repeating strip. Each loop of wire sags from y=3 to y=10; bulbs hang at the quarter points and middles. */
function strip(wire: boolean, bulbs: number[], glow: boolean) {
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="34" viewBox="0 0 240 34">',
    wire
      ? '<path d="M0 3 Q30 17 60 3 Q90 17 120 3 Q150 17 180 3 Q210 17 240 3" fill="none" stroke="#3f6e52" stroke-width="1.5"/>'
      : "",
    ...bulbs.map((i) => {
      const color = BULBS[i];
      const x = 15 + i * 30;
      const y = i % 2 === 0 ? 8.25 : 10;
      return (
        (glow ? `<circle cx="${x}" cy="${y + 7}" r="9" fill="${color}" opacity="0.28"/>` : "") +
        `<rect x="${x - 2}" y="${y - 1}" width="4" height="4" rx="1" fill="#1f4732"/>` +
        `<ellipse cx="${x}" cy="${y + 7}" rx="3.6" ry="5" fill="${color}" opacity="${glow ? 1 : 0.45}"/>`
      );
    }),
    "</svg>",
  ].join("");
  return { backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, backgroundRepeat: "repeat-x" };
}
const UNLIT = strip(true, [0, 1, 2, 3, 4, 5, 6, 7], false);
const EVEN = strip(false, [0, 2, 4, 6], true);
const ODD = strip(false, [1, 3, 5, 7], true);

/** A string of Christmas lights under the top edge. Every other bulb takes its turn. */
function Lights() {
  return (
    <div aria-hidden="true" className="pointer-events-none relative h-[34px] w-full">
      <div className="absolute inset-0" style={UNLIT} />
      <div className="bunot-twinkle absolute inset-0" style={EVEN} />
      <div className="bunot-twinkle absolute inset-0" style={{ ...ODD, animationDelay: "-1.8s" }} />
    </div>
  );
}

export function SiteHeader() {
  const { isElder, toggleElder } = useElderMode();

  return (
    <header>
      <Lights />
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 px-5 pt-1 sm:px-8">
        <Link href="/" className={cn(control, "-ml-3.5 gap-2")}>
          <ParolMark />
          <span className="font-display text-xl font-extrabold tracking-tight text-warm">Bunot!</span>
        </Link>

        <nav aria-label="Main navigation" className="flex items-center gap-1">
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
            <span>Big text</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
