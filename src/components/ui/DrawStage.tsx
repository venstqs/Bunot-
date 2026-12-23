"use client";

import { useCallback, useState, type CSSProperties } from "react";
import { cn } from "../lib/cn";
import { playChime, playPick, playRustle } from "../lib/sound";
import { Slip, type SlipProps } from "./Slip";

/**
 * bowl: every slip still inside. mixing: they tumble. picked: one rises out, still folded.
 * open: unfolded, with confetti. closed: folded again, for a second look without the show.
 */
export type DrawPhase = "bowl" | "mixing" | "picked" | "open" | "closed";

const MIX_MS = 2_300;
const RISE_MS = 750;
/** The held breath between having a slip in hand and reading it. */
const BREATH_MS = 550;

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Runs the show around `prepare`, which gets the name ready while the slips tumble. */
export function useDrawShow(initial: DrawPhase) {
  const [phase, setPhase] = useState<DrawPhase>(initial);
  const play = useCallback(async (prepare: () => Promise<void>) => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      await prepare();
      setPhase("open");
      playChime();
      return;
    }
    setPhase("mixing");
    playRustle(MIX_MS);
    try {
      await Promise.all([prepare(), pause(MIX_MS)]);
    } catch (error) {
      setPhase("bowl");
      throw error;
    }
    setPhase("picked");
    playPick();
    navigator.vibrate?.(30);
    await pause(RISE_MS + BREATH_MS);
    setPhase("open");
    playChime();
    navigator.vibrate?.([40, 60, 90]);
  }, []);
  return { phase, setPhase, play };
}

/** Where each slip rests in the bowl, and how far it flies while mixing. */
const SLIPS = [
  { x: 84, y: 206, r: -14, dx: 70, dy: -120, turn: 300, ms: 620 },
  { x: 132, y: 214, r: 8, dx: -60, dy: -150, turn: -340, ms: 700 },
  { x: 176, y: 204, r: 18, dx: -80, dy: -105, turn: 260, ms: 560 },
  { x: 70, y: 180, r: 22, dx: 95, dy: -85, turn: -280, ms: 660 },
  { x: 122, y: 184, r: -24, dx: 40, dy: -135, turn: 360, ms: 740 },
  { x: 166, y: 182, r: -6, dx: -45, dy: -120, turn: -300, ms: 600 },
  { x: 194, y: 172, r: 30, dx: -100, dy: -75, turn: 320, ms: 680 },
  { x: 92, y: 158, r: 6, dx: 60, dy: -90, turn: -260, ms: 580 },
  { x: 146, y: 156, r: -16, dx: -30, dy: -110, turn: 300, ms: 640 },
];

const CONFETTI_COLORS = ["#d42f3f", "#f2c14e", "#fbf7ef", "#5cc489"];
/** Fixed directions, so server and browser draw the same thing. */
const CONFETTI = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const reach = 120 + ((i * 47) % 70);
  return {
    x: Math.round(Math.cos(angle) * reach),
    y: Math.round(Math.sin(angle) * reach * 0.8 - 50),
    turn: 200 + ((i * 83) % 400),
    delay: (i * 29) % 140,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    round: i % 3 === 0,
  };
});

export function DrawStage({ phase, ...slip }: Omit<SlipProps, "open" | "pile"> & { phase: DrawPhase }) {
  const inBowl = phase === "bowl" || phase === "mixing";
  const rising = phase === "picked";
  return (
    <div className="pointer-events-none relative h-[272px] w-full max-w-[340px]">
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 flex justify-center transition-[opacity,transform] duration-500",
          !inBowl && "translate-y-10 opacity-0",
        )}
      >
        <Bowl mixing={phase === "mixing"} />
      </div>

      <div
        // Starts bowl-sized and deep inside, then rises toward you.
        className="absolute inset-0 ease-[cubic-bezier(.2,1.2,.4,1)]"
        style={{
          transitionProperty: "opacity, transform",
          transitionDuration: inBowl ? "0ms" : `${RISE_MS}ms`,
          opacity: inBowl ? 0 : 1,
          transform: inBowl ? "translateY(50px) scale(0.2) rotate(-25deg)" : "none",
        }}
      >
        <div className={cn(rising && "motion-safe:animate-[bunot-quiver_0.18s_linear_0.75s_3]")}>
          <Slip {...slip} open={phase === "open"} pile={phase === "closed"} />
        </div>
      </div>

      {phase === "open" ? <Confetti /> : null}
    </div>
  );
}

function Bowl({ mixing }: { mixing: boolean }) {
  return (
    <div className={cn("relative h-[272px] w-[300px]", mixing && "motion-safe:animate-[bunot-rattle_0.24s_linear_infinite]")}>
      <svg viewBox="0 0 300 272" className="absolute inset-0" fill="none">
        <ellipse cx="150" cy="262" rx="88" ry="8" fill="#000" opacity="0.35" />
        <ellipse cx="150" cy="122" rx="112" ry="16" fill="#0a1d13" stroke="#8fb39e" strokeOpacity="0.55" strokeWidth="2" />
      </svg>
      {SLIPS.map((s, i) => (
        <span
          key={i}
          className={cn(
            "absolute top-0 left-0 h-[26px] w-[58px] rounded-[3px] bg-gradient-to-b from-paper-shade from-20% to-paper to-45% shadow-[0_2px_5px_rgba(0,0,0,0.4)]",
            mixing && "motion-safe:animate-[bunot-tumble_var(--ms)_ease-in-out_infinite_alternate]",
          )}
          style={
            {
              transform: `translate(${s.x - 10}px, ${s.y}px) rotate(${s.r}deg)`,
              "--from": `translate(${s.x - 10}px, ${s.y}px) rotate(${s.r}deg)`,
              "--to": `translate(${s.x - 10 + s.dx}px, ${s.y + s.dy}px) rotate(${s.r + s.turn}deg)`,
              "--ms": `${s.ms}ms`,
            } as CSSProperties
          }
        />
      ))}
      {/* The front of the glass, over the slips. */}
      <svg viewBox="0 0 300 272" className="absolute inset-0" fill="none">
        <path
          d="M38 122 C34 206 78 260 150 260 C222 260 266 206 262 122 C240 143 60 143 38 122 Z"
          fill="#cfe8d8"
          fillOpacity="0.13"
          stroke="#8fb39e"
          strokeOpacity="0.55"
          strokeWidth="2"
        />
        <path d="M56 156 C58 194 74 220 96 236" stroke="#fbf7ef" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Waits 260ms by default, until the slip has swung most of the way open. */
export function Confetti({ wait = 260 }: { wait?: number }) {
  return (
    <div aria-hidden="true" className="absolute top-1/2 left-1/2 motion-reduce:hidden">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="absolute h-2.5 w-1.5 opacity-0 motion-safe:animate-[bunot-burst_1.3s_cubic-bezier(.15,.7,.4,1)_var(--delay)_both]"
          style={
            {
              backgroundColor: c.color,
              borderRadius: c.round ? "50%" : 1,
              "--x": `${c.x}px`,
              "--y": `${c.y}px`,
              "--turn": `${c.turn}deg`,
              "--delay": `${wait + c.delay}ms`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
