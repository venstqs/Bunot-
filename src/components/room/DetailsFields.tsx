"use client";

import { SelectField, TextField } from "@/components/ui";
import { LIMITS } from "@/lib/contract";
import { addDays, formatLocalDate } from "../lib/format";

export type Details = {
  name: string;
  budget: string;
  exchangeDate: string;
  hulaDays: number;
  timezone: string;
};

const ZONES = [
  ["Asia/Manila", "Philippines"],
  ["Asia/Singapore", "Singapore, Hong Kong"],
  ["Asia/Tokyo", "Japan, Korea"],
  ["Asia/Dubai", "Dubai"],
  ["Asia/Riyadh", "Saudi Arabia, Qatar"],
  ["Europe/London", "United Kingdom"],
  ["Europe/Rome", "Italy, most of Europe"],
  ["America/New_York", "New York, Toronto"],
  ["America/Chicago", "Chicago, Winnipeg"],
  ["America/Los_Angeles", "California, Vancouver"],
  ["Pacific/Honolulu", "Hawaii"],
  ["Australia/Sydney", "Sydney, Melbourne"],
] as const;

export const detailsReady = (d: Details) =>
  d.name.trim() !== "" && Number.isInteger(Number(d.budget)) && Number(d.budget) >= 1 && d.exchangeDate !== "";

/** Used to create a room and to change one. */
export function DetailsFields({ value, onChange }: { value: Details; onChange: (next: Details) => void }) {
  const set = (change: Partial<Details>) => onChange({ ...value, ...change });
  const first = value.exchangeDate && addDays(value.exchangeDate, -value.hulaDays);
  const last = value.exchangeDate && addDays(value.exchangeDate, -1);
  const known = ZONES.some(([zone]) => zone === value.timezone);
  return (
    <div className="space-y-5">
      <TextField label="Room name" maxLength={80} value={value.name} placeholder="Santos Family Christmas" onChange={(e) => set({ name: e.target.value })} />
      <TextField label="Budget per gift, in pesos" inputMode="numeric" value={value.budget} onChange={(e) => set({ budget: e.target.value.replace(/\D/g, "").slice(0, 7) })} />
      <TextField label="Exchange date" type="date" value={value.exchangeDate} onChange={(e) => set({ exchangeDate: e.target.value })} />
      <SelectField
        label="Days of hints and guesses"
        value={value.hulaDays}
        onChange={(e) => set({ hulaDays: Number(e.target.value) })}
        hint={
          first && last
            ? value.hulaDays === 1
              ? `Guessing is on ${formatLocalDate(first)}, the day before the exchange.`
              : `Guessing Week runs ${formatLocalDate(first)} to ${formatLocalDate(last)}. Draw names later than that and it starts the same day, shorter.`
            : undefined
        }
      >
        {Array.from({ length: LIMITS.maxHulaDays }, (_, i) => (
          <option key={i} value={i + 1}>
            {i === 0 ? "1 day" : `${i + 1} days`}
          </option>
        ))}
      </SelectField>
      <SelectField
        label="Time zone"
        hint="Each new day starts at midnight here."
        value={value.timezone}
        onChange={(e) => set({ timezone: e.target.value })}
      >
        {!known ? <option value={value.timezone}>{value.timezone}</option> : null}
        {ZONES.map(([zone, label]) => (
          <option key={zone} value={zone}>
            {label}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
