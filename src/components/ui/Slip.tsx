import type { ReactNode } from "react";

const HALF = 136; // px, height of one half of the slip
const SLIP_SWING_MS = 520;

const face = {
  position: "absolute",
  inset: 0,
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
} as const;

export type SlipProps = {
  open: boolean;
  /** Show the other folded slips behind it while closed. */
  pile?: boolean;
  /** Printed on the outside of the fold: whose room this is. */
  outside: ReactNode;
  name: string;
  /** The lower half, under the crease. */
  children: ReactNode;
};

/** A folded Secret Santa slip. Its top half swings up on the crease to show the name. */
export function Slip({ open, pile = true, outside, name, children }: SlipProps) {
  return (
    // Folded parts reach past the visible paper, so the slip must never catch taps meant for others.
    <div className="pointer-events-none relative w-full max-w-[340px]" style={{ height: HALF * 2, perspective: 1100 }}>
      {/* The rest of the pile, still folded. Gone once a slip is open. */}
      {["translate(-34px, 12px) rotate(-9deg)", "translate(30px, 22px) rotate(7deg)"].map((transform) => (
        <div
          key={transform}
          aria-hidden="true"
          className="absolute inset-x-6 rounded-slip bg-paper-shade shadow-[0_10px_24px_-10px_rgba(0,0,0,0.7)] transition-opacity duration-300"
          style={{ top: HALF / 2, height: HALF, transform, opacity: open || !pile ? 0 : 1 }}
        >
          <div className="h-2 rounded-t-slip bg-gradient-to-b from-[#d8ccb6] to-transparent" />
        </div>
      ))}

      {/* Folded, the slip sits in the middle of the space; open, it fills it. */}
      <div
        className="absolute inset-x-0 top-0 transition-transform ease-[cubic-bezier(.2,.7,.2,1)]"
        style={{
          height: HALF * 2,
          transitionDuration: `${SLIP_SWING_MS}ms`,
          transform: open ? "translateY(0)" : `translateY(-${HALF / 2}px) rotate(-2deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Bottom half: always lies flat. */}
        <div
          className="absolute inset-x-0 overflow-hidden rounded-b-slip bg-paper px-6 pb-5 text-ink shadow-[0_22px_40px_-16px_rgba(0,0,0,0.7)]"
          style={{ top: HALF, height: HALF }}
        >
          <div className="-mx-6 h-3 bg-gradient-to-b from-[rgba(14,38,25,0.09)] to-transparent" />
          {children}
        </div>

        {/* Top half: hinged on the crease, swings up when opened. */}
        <div
          className="absolute inset-x-0 transition-transform ease-[cubic-bezier(.3,.6,.2,1)]"
          style={{
            top: HALF,
            height: HALF,
            transformOrigin: "top",
            transformStyle: "preserve-3d",
            transitionDuration: `${SLIP_SWING_MS}ms`,
            transform: open ? "rotateX(180deg)" : "rotateX(0deg)",
          }}
        >
          {/* Outside of the fold, seen while closed. */}
          <div
            style={face}
            className="flex items-center justify-between gap-4 rounded-slip bg-paper px-6 text-ink shadow-[inset_0_14px_16px_-12px_rgba(14,38,25,0.35)]"
          >
            <span className="font-display text-2xl font-extrabold tracking-tight text-ink-berry">Bunot!</span>
            <span className="text-right text-sm leading-tight text-ink-soft">{outside}</span>
          </div>
          {/* Inside, upright once swung open. */}
          <div
            style={{ ...face, transform: "rotateX(180deg)" }}
            className="flex flex-col justify-end rounded-t-slip bg-gradient-to-b from-paper from-70% to-[#f4ecdc] px-6 pb-3 text-ink"
          >
            <p className="text-sm text-ink-soft">You&apos;re the Secret Santa for</p>
            <p
              className="font-condensed leading-[0.95] font-extrabold tracking-tight break-words text-ink-berry"
              style={{ fontSize: name.length <= 13 ? 52 : name.length <= 22 ? 36 : 26 }}
            >
              {name}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
