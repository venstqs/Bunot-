"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

/** Sample names for the demo slip. Not the mock room, and never real data. */
const SLIPS = [
  { name: "Grandma Nena", wish: "Warm slippers, size 6" },
  { name: "Uncle Boy", wish: "Barbecue tongs" },
  { name: "Bea", wish: "A watercolor set" },
  { name: "Mark", wish: "USB-C cable, 2 meters" },
  { name: "Junior", wish: "Toy dinosaur, the green one!" },
] as const;

const HALF = 136; // px, height of one half of the slip
const SWING_MS = 520;

const face = {
  position: "absolute",
  inset: 0,
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

/**
 * A folded Secret Santa slip. "Draw a name" unfolds it: the top half swings up on its crease
 * to show who you got. The one moving thing on the landing page.
 */
export function BunotSlip() {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const slip = SLIPS[index]!;

  function draw() {
    if (!open) {
      setOpen(true);
      return;
    }
    // Fold it back, swap the name while it is closed, then open the new one.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOpen(false);
    timer.current = window.setTimeout(
      () => {
        setIndex((i) => (i + 1) % SLIPS.length);
        setOpen(true);
      },
      still ? 0 : SWING_MS + 120,
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[340px]" style={{ height: HALF * 2, perspective: 1100 }}>
        {/* The rest of the pile, still folded. Gone once a slip is open. */}
        {["translate(-34px, 12px) rotate(-9deg)", "translate(30px, 22px) rotate(7deg)"].map((transform) => (
          <div
            key={transform}
            aria-hidden="true"
            className="absolute inset-x-6 rounded-slip bg-paper-shade shadow-[0_10px_24px_-10px_rgba(0,0,0,0.7)] transition-opacity duration-300"
            style={{ top: HALF / 2, height: HALF, transform, opacity: open ? 0 : 1 }}
          >
            <div className="h-2 rounded-t-slip bg-gradient-to-b from-[#d8ccb6] to-transparent" />
          </div>
        ))}

        {/* Folded, the slip sits in the middle of the space; open, it fills it. */}
        <div
          className="absolute inset-x-0 top-0 transition-transform ease-[cubic-bezier(.2,.7,.2,1)]"
          style={{
            height: HALF * 2,
            transitionDuration: `${SWING_MS}ms`,
            transform: open ? "translateY(0)" : `translateY(-${HALF / 2}px) rotate(-2deg)`,
            transformStyle: "preserve-3d",
          }}
        >
          {/* Bottom half: always lies flat. */}
          <div
            className="absolute inset-x-0 rounded-b-slip bg-paper px-6 pb-5 text-ink shadow-[0_22px_40px_-16px_rgba(0,0,0,0.7)]"
            style={{ top: HALF, height: HALF }}
          >
            <div className="-mx-6 h-3 bg-gradient-to-b from-[rgba(14,38,25,0.09)] to-transparent" />
            <p className="mt-2 text-sm text-ink-soft">They&apos;d love</p>
            <p className="mt-0.5 text-lg font-semibold leading-snug">{slip.wish}</p>
            <p className="mt-3 text-sm text-ink-soft">₱500 budget, gifts on Dec 24</p>
          </div>

          {/* Top half: hinged on the crease, swings up when opened. */}
          <div
            className="absolute inset-x-0 transition-transform ease-[cubic-bezier(.3,.6,.2,1)]"
            style={{
              top: HALF,
              height: HALF,
              transformOrigin: "top",
              transformStyle: "preserve-3d",
              transitionDuration: `${SWING_MS}ms`,
              transform: open ? "rotateX(180deg)" : "rotateX(0deg)",
            }}
          >
            {/* Outside of the fold, seen while closed. */}
            <div
              style={face}
              className="flex items-center justify-between rounded-slip bg-paper px-6 text-ink shadow-[inset_0_14px_16px_-12px_rgba(14,38,25,0.35)]"
            >
              <span className="font-display text-2xl font-extrabold tracking-tight text-ink-berry">Bunot!</span>
              <span className="text-right text-sm leading-tight text-ink-soft">
                Dela Cruz family
                <br />
                Christmas 2026
              </span>
            </div>
            {/* Inside, upright once swung open. */}
            <div
              style={{ ...face, transform: "rotateX(180deg)" }}
              className="flex flex-col justify-end rounded-t-slip bg-gradient-to-b from-paper from-70% to-[#f4ecdc] px-6 pb-3 text-ink"
            >
              <p className="text-sm text-ink-soft">You&apos;re the Secret Santa for</p>
              <p className="font-condensed text-[52px] leading-[0.95] font-extrabold tracking-tight text-ink-berry">
                {slip.name}
              </p>
            </div>
          </div>
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {open ? `You drew ${slip.name}. They would love: ${slip.wish}.` : ""}
      </p>

      <Button variant="secondary" size="lg" onClick={draw} className="mt-6 min-w-[200px]">
        {open ? "Draw another" : "Draw a name"}
      </Button>
    </div>
  );
}
