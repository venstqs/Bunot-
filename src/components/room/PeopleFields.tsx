"use client";

import { useState } from "react";
import { Button, SelectField, TextField } from "@/components/ui";

/** Adds one name, or a whole pasted list with commas or line breaks. */
export function AddNames({ onAdd, taken }: { onAdd: (names: string[]) => void; taken: string[] }) {
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);

  function add(value: string) {
    const seen = new Set(taken.map((n) => n.toLowerCase()));
    const fresh: string[] = [];
    let skipped = 0;
    for (const part of value.split(/[\n,;]+/)) {
      const name = part.trim().replace(/\s+/g, " ").slice(0, 40);
      if (!name) continue;
      if (seen.has(name.toLowerCase())) skipped += 1;
      else fresh.push(name);
      seen.add(name.toLowerCase());
    }
    setNote(skipped > 0 ? "That name is already on the list. Add a last initial to tell them apart." : null);
    if (fresh.length > 0) onAdd(fresh);
    setText("");
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        add(text);
      }}
    >
      <div className="flex items-end gap-2">
        <TextField
          className="flex-1"
          label="Add a name"
          value={text}
          placeholder="Aunt Luz"
          onChange={(event) => setText(event.target.value)}
          onPaste={(event) => {
            const pasted = event.clipboardData.getData("text");
            if (!/[\n,;]/.test(pasted)) return;
            event.preventDefault();
            add(pasted);
          }}
        />
        <Button type="submit" variant="secondary" size="lg" disabled={!text.trim()}>
          Add
        </Button>
      </div>
      <p role="status" className="mt-1.5 text-sm text-muted">
        {note ?? "You can paste a whole list, separated by commas or lines."}
      </p>
    </form>
  );
}

export type PersonOption = { id: string; name: string };

/** Pairs that must not draw each other. Works on ids or names; it only compares them. */
export function PairPicker({
  people,
  pairs,
  onChange,
  disabled = false,
}: {
  people: PersonOption[];
  pairs: [string, string][];
  onChange: (pairs: [string, string][]) => void;
  disabled?: boolean;
}) {
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "";
  const exists = pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  return (
    <div>
      {pairs.length > 0 ? (
        <ul className="mb-5 space-y-2">
          {pairs.map((pair) => (
            <li key={pair.join()} className="flex items-center justify-between gap-3 rounded-control bg-inset py-1 pr-1 pl-4">
              <span className="min-w-0 break-words">
                {nameOf(pair[0])} and {nameOf(pair[1])}
              </span>
              <Button
                variant="ghost"
                disabled={disabled}
                aria-label={`Allow ${nameOf(pair[0])} and ${nameOf(pair[1])} again`}
                onClick={() => onChange(pairs.filter((p) => p !== pair))}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      <div className="grid grid-cols-2 gap-3">
        {([["This person", a, setA, b], ["and this person", b, setB, a]] as const).map(
          ([label, value, set, other]) => (
            <SelectField key={label} label={label} value={value} onChange={(e) => set(e.target.value)}>
              <option value="">Choose…</option>
              {people
                .filter((p) => p.id !== other)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </SelectField>
          ),
        )}
      </div>
      <Button
        variant="secondary"
        fullWidth
        className="mt-3"
        disabled={disabled || !a || !b || exists}
        onClick={() => {
          onChange([...pairs, [a, b]]);
          setA("");
          setB("");
        }}
      >
        {exists ? "Already on the list" : "Keep them apart"}
      </Button>
    </div>
  );
}
