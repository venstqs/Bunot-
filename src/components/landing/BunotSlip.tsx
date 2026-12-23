"use client";

import { useState } from "react";
import { Button, DrawStage, SoundToggle, useDrawShow } from "@/components/ui";

/** Sample names for the demo. Not the mock room, and never real data. */
const SLIPS = [
  { name: "Grandma Nena", wish: "Warm slippers, size 6" },
  { name: "Uncle Boy", wish: "Barbecue tongs" },
  { name: "Bea", wish: "A watercolor set" },
  { name: "Mark", wish: "USB-C cable, 2 meters" },
  { name: "Junior", wish: "Toy dinosaur, the green one!" },
] as const;

/** The same draw the family gets, with made-up names. Nothing moves until you press it. */
export function BunotSlip() {
  const { phase, play } = useDrawShow("bowl");
  const [index, setIndex] = useState(-1);
  const slip = SLIPS[Math.max(index, 0)]!;
  const open = phase === "open";
  const busy = phase === "mixing" || phase === "picked";

  return (
    <div className="flex flex-col items-center">
      <DrawStage
        phase={phase}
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
      </DrawStage>

      <p aria-live="polite" className="sr-only">
        {open ? `You drew ${slip.name}. They would love: ${slip.wish}.` : ""}
      </p>

      <Button
        variant="secondary"
        size="lg"
        aria-disabled={busy}
        onClick={() => {
          if (!busy) void play(async () => setIndex((i) => (i + 1) % SLIPS.length));
        }}
        className="mt-6 min-w-[200px]"
      >
        {busy ? "Mixing the bowl…" : open ? "Draw another" : "Try drawing a name"}
      </Button>
      <SoundToggle />
    </div>
  );
}
