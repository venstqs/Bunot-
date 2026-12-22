"use client";

import { useState } from "react";
import { Button, Chip } from "@/components/ui";
import { LIMITS } from "@/lib/contract";
import type { PersonOption } from "./PeopleFields";

/** Person id to household number. People who are not in it live on their own. */
export type HouseholdMap = Record<string, number>;

/** Tap the people who live together. Nobody draws someone from their own household. */
export function Households({
  people,
  value,
  onChange,
}: {
  people: PersonOption[];
  value: HouseholdMap;
  onChange: (next: HouseholdMap) => void;
}) {
  const used = people.map((p) => value[p.id] ?? 0);
  const [extra, setExtra] = useState(0);
  const count = Math.min(Math.max(extra, ...used), LIMITS.maxHouseholds);
  const isFree = (p: PersonOption) => value[p.id] === undefined;

  function toggle(id: string, household: number) {
    const next = { ...value };
    if (next[id] === household) delete next[id];
    else next[id] = household;
    onChange(next);
  }

  return (
    <div className="space-y-3">
      {Array.from({ length: count }, (_, i) => i + 1).map((household) => {
        const members = people.filter((p) => value[p.id] === household);
        const options = people.filter((p) => value[p.id] === household || isFree(p));
        return (
          <fieldset key={household} className="rounded-panel bg-card p-4">
            <legend className="sr-only">Household {household}</legend>
            <p aria-hidden="true" className="font-display text-lg font-bold">
              Household {household}
            </p>
            <p className="mt-0.5 text-sm text-muted">
              {members.length === 0 ? "Tap everyone who lives here." : `${members.length} living here`}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {options.map((p) => (
                <Chip key={p.id} selected={value[p.id] === household} onClick={() => toggle(p.id, household)}>
                  {p.name}
                </Chip>
              ))}
              {options.length === 0 ? (
                <p className="text-sm text-muted">Everyone is already in another household.</p>
              ) : null}
            </div>
            {members.length > people.length / 2 ? (
              <p role="alert" className="mt-3 text-sm font-medium text-[var(--bunot-danger-text)]">
                That&apos;s more than half of the family, so some of them would have to draw each other. Take
                someone out, or add more people from other households.
              </p>
            ) : null}
          </fieldset>
        );
      })}
      <Button
        variant="secondary"
        fullWidth
        disabled={count >= LIMITS.maxHouseholds || !people.some(isFree)}
        onClick={() => setExtra(count + 1)}
      >
        {count === 0 ? "Add a household" : "Add another household"}
      </Button>
    </div>
  );
}
