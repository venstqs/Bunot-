"use client";

import { useStored } from "../lib/useStored";

const STEPS = ["Found the gift", "Wrapped it", "Put it under the tree"] as const;

/** Private to this phone: nobody can see from the room that a gift is late, or whose it is. */
export function GiftChecklist({ code, playerId }: { code: string; playerId: string }) {
  const [saved, save] = useStored(`bunot:gift:${code}:${playerId}`);
  const done = STEPS.map((_, i) => saved?.[i] === "1");
  return (
    <fieldset className="mt-10 first:mt-0">
      <legend className="font-display text-2xl font-bold">Your gift</legend>
      <p className="mt-1 text-muted">Only for you, and only on this phone.</p>
      <div className="mt-4 space-y-2.5">
        {STEPS.map((step, i) => (
          <label
            key={step}
            className="flex min-h-[52px] cursor-pointer items-center gap-4 rounded-control bg-card px-4 py-3 font-semibold"
          >
            <input
              type="checkbox"
              checked={done[i]}
              onChange={(e) => save(done.map((d, k) => ((k === i ? e.target.checked : d) ? "1" : "0")).join(""))}
              className="h-6 w-6 shrink-0 accent-[var(--bunot-berry)]"
            />
            <span className={done[i] ? "text-muted line-through" : ""}>{step}</span>
          </label>
        ))}
      </div>
      <p aria-live="polite" className="mt-3 font-semibold text-gold">
        {done.every(Boolean) ? "All set. Now act natural." : ""}
      </p>
    </fieldset>
  );
}
