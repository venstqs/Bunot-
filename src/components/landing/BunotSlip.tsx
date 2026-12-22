"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Slip, SLIP_SWING_MS } from "@/components/ui";

/** Sample names for the demo slip. Not the mock room, and never real data. */
const SLIPS = [
  { name: "Grandma Nena", wish: "Warm slippers, size 6" },
  { name: "Uncle Boy", wish: "Barbecue tongs" },
  { name: "Bea", wish: "A watercolor set" },
  { name: "Mark", wish: "USB-C cable, 2 meters" },
  { name: "Junior", wish: "Toy dinosaur, the green one!" },
] as const;

/** The demo on the landing page, and the one thing on it that moves. */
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
      still ? 0 : SLIP_SWING_MS + 120,
    );
  }

  return (
    <div className="flex flex-col items-center">
      <Slip
        open={open}
        name={slip.name}
        outside={
          <>
            Dela Cruz family
            <br />
            Christmas 2026
          </>
        }
      >
        <p className="mt-2 text-sm text-ink-soft">They&apos;d love</p>
        <p className="mt-0.5 text-lg font-semibold leading-snug">{slip.wish}</p>
        <p className="mt-3 text-sm text-ink-soft">₱500 budget, gifts on Dec 24</p>
      </Slip>

      <p aria-live="polite" className="sr-only">
        {open ? `You drew ${slip.name}. They would love: ${slip.wish}.` : ""}
      </p>

      <Button variant="secondary" size="lg" onClick={draw} className="mt-6 min-w-[200px]">
        {open ? "Draw another" : "Try drawing a name"}
      </Button>
    </div>
  );
}
