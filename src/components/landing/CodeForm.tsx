"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { RoomCode } from "@/lib/contract";

/** For someone who heard the code over the phone instead of getting the link. */
export function CodeForm() {
  const router = useRouter();
  const [error, setError] = useState(false);

  function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = RoomCode.safeParse(new FormData(event.currentTarget).get("code"));
    if (code.success) router.push(`/r/${code.data}`);
    setError(!code.success);
  }

  return (
    <form onSubmit={open} className="mt-6 max-w-[24rem]">
      <label htmlFor="room-code" className="text-sm text-muted">
        Already have a room? Open the link you got, or type its five letters.
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="room-code"
          name="code"
          maxLength={7}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={error}
          aria-describedby={error ? "room-code-error" : undefined}
          className="min-h-[48px] w-36 rounded-control bg-inset px-4 text-lg font-semibold tracking-widest uppercase border border-border-strong focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
        />
        <Button type="submit" variant="secondary">
          Open room
        </Button>
      </div>
      {error ? (
        <p id="room-code-error" role="alert" className="mt-2 text-sm text-[var(--bunot-danger-text)]">
          A room code is five letters. It never uses I, L or O.
        </p>
      ) : null}
    </form>
  );
}
