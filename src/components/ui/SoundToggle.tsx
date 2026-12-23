"use client";

import { SOUND_KEY } from "../lib/sound";
import { useStored } from "../lib/useStored";

/** Someone may be drawing a name at the back of a quiet room. */
export function SoundToggle() {
  const [saved, save] = useStored(SOUND_KEY);
  const isOn = saved !== "off";
  return (
    <button
      type="button"
      aria-pressed={isOn}
      aria-label="Sound"
      onClick={() => save(isOn ? "off" : "on")}
      className="mt-1 inline-flex min-h-[var(--bunot-touch-min)] cursor-pointer items-center gap-2 px-3 text-sm text-muted hover:text-warm"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
        {isOn ? <path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11" /> : <path d="m17 9.5 5 5m0-5-5 5" />}
      </svg>
      <span>{isOn ? "Sound on" : "Sound off"}</span>
    </button>
  );
}
