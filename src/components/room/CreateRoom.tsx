"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { Button, Chip, ErrorNote, ProgressBar, TextField } from "@/components/ui";
import { api } from "@/lib/api-client";
import { LIMITS } from "@/lib/contract";
import { DetailsFields, detailsReady, fromDetails, newDetails } from "./DetailsFields";
import { Households, type HouseholdMap } from "./Households";
import { AddNames, PairPicker } from "./PeopleFields";
import { PinSetup } from "./PinSetup";
import { errorText } from "./useRoom";

const ORGANIZER = "\0me";
type Person = { name: string; isKid: boolean };
const STEPS = ["The exchange", "The family", "Keep apart", "Your PIN"] as const;

export function CreateRoom({ defaultDate, familyKey }: { defaultDate: string; familyKey?: string | undefined }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [details, setDetails] = useState(() => newDetails(defaultDate));
  const [me, setMe] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [pairs, setPairs] = useState<[string, string][]>([]);
  /** By name; the organizer is ORGANIZER, since their own name can still change. */
  const [homes, setHomes] = useState<HouseholdMap>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Each step reads as a new page, so start at its top and tell screen readers.
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = useRef(0);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    heading.current?.focus();
  }, [step]);

  const myName = me.trim();
  const names = [myName, ...people.map((p) => p.name)];
  const isDuplicate = people.some((p) => p.name.toLowerCase() === myName.toLowerCase());
  const missing = LIMITS.minPlayers - names.length;

  const options = [{ id: ORGANIZER, name: myName }, ...people.map((p) => ({ id: p.name, name: p.name }))];
  const nameOf = (id: string) => (id === ORGANIZER ? myName : id);

  async function create(pin: string) {
    setBusy(true);
    setError(null);
    try {
      const { room } = await api.createRoom({
        ...fromDetails(details),
        organizer: { displayName: myName, pin, household: homes[ORGANIZER] ?? null },
        players: people.map((p) => ({ displayName: p.name, isKid: p.isKid, household: homes[p.name] ?? null })),
        blockedPairs: pairs.map(([a, b]) => [nameOf(a), nameOf(b)]),
        ...(familyKey ? { familyKey } : {}),
      });
      await api.updateRoom(room.code, { status: "joining" });
      router.push(`/r/${room.code}/organize`);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  }

  const canGoOn = [
    detailsReady(details) && myName !== "" && !isDuplicate,
    missing <= 0 && names.length <= LIMITS.maxPlayers,
    true,
    false,
  ][step];

  return (
    <PageShell size="phone">
      <ProgressBar variant="steps" label={`Step ${step + 1} of ${STEPS.length}`} valueLabel="" value={step + 1} max={STEPS.length} />
      <h1 ref={heading} tabIndex={-1} className="mt-6 font-condensed text-6xl leading-[0.9] font-extrabold outline-none">
        {STEPS[step]}
      </h1>

      <div className="mt-8">
        {step === 0 ? (
          <div className="space-y-5">
            {familyKey ? (
              <p className="rounded-control bg-card p-4 text-sm text-muted">
                This room is linked to last year&apos;s. Use the same names, and nobody draws the same person twice in a row.
              </p>
            ) : null}
            <TextField label="Your name, as the family knows you" maxLength={40} value={me} placeholder="Aunt Baby" onChange={(e) => setMe(e.target.value)} />
            {isDuplicate ? <ErrorNote>Someone else on the list has that name.</ErrorNote> : null}
            <DetailsFields value={details} onChange={setDetails} />
          </div>
        ) : null}

        {step === 1 ? (
          <div>
            <AddNames taken={names} onAdd={(added) => setPeople([...people, ...added.map((name) => ({ name, isKid: false }))])} />
            <ul className="mt-6 space-y-2">
              <li className="rounded-control bg-card px-4 py-3.5">
                {myName} <span className="text-sm text-muted">(you)</span>
              </li>
              {people.map((person) => (
                <li key={person.name} className="flex items-center gap-2 rounded-control bg-card py-1.5 pr-1.5 pl-4">
                  <span className="min-w-0 flex-1 break-words">{person.name}</span>
                  <Chip
                    selected={person.isKid}
                    aria-label={`${person.name} is a kid`}
                    onClick={() =>
                      setPeople(people.map((p) => (p === person ? { ...p, isKid: !p.isKid } : p)))
                    }
                  >
                    Kid
                  </Chip>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${person.name}`}
                    onClick={() => {
                      setPeople(people.filter((p) => p !== person));
                      setPairs(pairs.filter((pair) => !pair.includes(person.name)));
                      setHomes(Object.fromEntries(Object.entries(homes).filter(([id]) => id !== person.name)));
                    }}
                  >
                    ×
                  </Button>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">
              {missing > 0
                ? `Add at least ${missing} more ${missing === 1 ? "person" : "people"}.`
                : `${names.length} people. You can add more until you draw names.`}
            </p>
            {names.length > LIMITS.maxPlayers ? (
              <ErrorNote>A room holds up to {LIMITS.maxPlayers} people.</ErrorNote>
            ) : null}
          </div>
        ) : null}

        {step === 2 ? (
          <div>
            <p className="mb-6 leading-relaxed text-muted">
              Skip this if anyone can draw anyone.
            </p>
            <h2 className="text-2xl font-bold">Households</h2>
            <p className="mt-1 mb-4 leading-relaxed text-muted">
              People who live together won&apos;t draw each other.
            </p>
            <Households people={options} value={homes} onChange={setHomes} />
            <h2 className="mt-10 text-2xl font-bold">Other pairs</h2>
            <p className="mt-1 mb-4 leading-relaxed text-muted">
              Anyone else who shouldn&apos;t draw each other, like a couple living apart.
            </p>
            <PairPicker people={options} pairs={pairs} onChange={setPairs} />
          </div>
        ) : null}

        {step === 3 ? <PinSetup onDone={(pin) => void create(pin)} loading={busy} error={error} /> : null}
      </div>

      <div className="mt-8 flex gap-3">
        {step > 0 ? (
          <Button variant="ghost" size="lg" disabled={busy} onClick={() => setStep(step - 1)}>
            Back
          </Button>
        ) : null}
        {step < 3 ? (
          <Button size="lg" className="flex-1" disabled={!canGoOn} onClick={() => setStep(step + 1)}>
            {step === 2 && pairs.length === 0 && Object.keys(homes).length === 0 ? "Skip" : "Next"}
          </Button>
        ) : null}
      </div>
    </PageShell>
  );
}
