"use client";

import { useState } from "react";
import { PinPad } from "@/components/ui";

/** Asks for a new PIN twice, so a slip of the thumb does not lock someone out. */
export function PinSetup({
  onDone,
  loading,
  error,
}: {
  onDone: (pin: string) => void;
  loading: boolean;
  error: string | null;
}) {
  const [first, setFirst] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [mismatch, setMismatch] = useState(false);

  function complete(pin: string) {
    setValue("");
    if (first === null) {
      setFirst(pin);
      setMismatch(false);
    } else if (pin === first) {
      onDone(pin);
      setFirst(null);
    } else {
      setFirst(null);
      setMismatch(true);
    }
  }

  return (
    <PinPad
      value={value}
      onChange={setValue}
      onComplete={complete}
      loading={loading}
      loadingText="One moment…"
      label={first === null ? "Choose a 4-digit PIN" : "Type it once more"}
      helperText={
        first === null
          ? "You'll use it to get back in. Don't share it, or they'll see who you drew."
          : "Just to be sure."
      }
      error={error ?? (mismatch ? "Those didn't match. Start again." : null)}
    />
  );
}
