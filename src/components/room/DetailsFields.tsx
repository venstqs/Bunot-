"use client";

import { SelectField, TextField, Toggle } from "@/components/ui";
import { LIMITS, type RoomSummary } from "@/lib/contract";
import { addDays, formatLocalDate } from "../lib/format";

export type Details = {
  name: string;
  hasBudget: boolean;
  budget: string;
  wishlists: boolean;
  hasWeek: boolean;
  hulaDays: number;
  exchangeDate: string;
  timezone: string;
};

export const newDetails = (exchangeDate: string): Details => ({
  name: "",
  hasBudget: false,
  budget: "500",
  wishlists: true,
  hasWeek: true,
  hulaDays: 5,
  exchangeDate,
  timezone: "Asia/Manila",
});

export const toDetails = (room: RoomSummary): Details => ({
  name: room.name,
  hasBudget: room.budgetPhp !== null,
  budget: String(room.budgetPhp ?? 500),
  wishlists: room.wishlists,
  hasWeek: room.hulaDays > 0,
  hulaDays: room.hulaDays || 5,
  exchangeDate: room.exchangeDate,
  timezone: room.timezone,
});

/** What the API takes. */
export const fromDetails = (d: Details) => ({
  name: d.name,
  budgetPhp: d.hasBudget ? Number(d.budget) : null,
  wishlists: d.wishlists,
  hulaDays: d.hasWeek ? d.hulaDays : 0,
  exchangeDate: d.exchangeDate,
  timezone: d.timezone,
});

export const detailsReady = (d: Details) =>
  d.name.trim() !== "" && d.exchangeDate !== "" && (!d.hasBudget || Number(d.budget) >= 1);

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

function weekHint({ exchangeDate, hulaDays }: Details) {
  if (!exchangeDate) return undefined;
  const first = formatLocalDate(addDays(exchangeDate, -hulaDays));
  if (hulaDays === 1) return `Guessing is on ${first}, the day before the exchange.`;
  return `Runs ${first} to ${formatLocalDate(addDays(exchangeDate, -1))}. Draw names later than that and it starts the same day, shorter.`;
}

/** Used to create a room and to change one. Two fields can change at once, so it hands over an update. */
export function DetailsFields(props: { value: Details; onChange: (update: (old: Details) => Details) => void }) {
  const { value, onChange } = props;
  const set = (change: Partial<Details>) => onChange((old) => ({ ...old, ...change }));
  const isListed = ZONES.some(([zone]) => zone === value.timezone);
  return (
    <div className="space-y-5">
      <TextField
        label="Room name"
        maxLength={80}
        value={value.name}
        placeholder="Santos Family Christmas"
        onChange={(e) => set({ name: e.target.value })}
      />
      <TextField
        label="Exchange date"
        type="date"
        value={value.exchangeDate}
        onChange={(e) => set({ exchangeDate: e.target.value })}
      />

      <fieldset className="pt-3">
        <legend className="font-display text-xl font-bold">House rules</legend>
        <p className="mt-1 text-sm text-muted">All optional. Keep only what your family would enjoy.</p>
        <div className="mt-4 space-y-2.5">
          <Toggle
            label="Budget"
            hint={value.hasBudget ? "A limit everyone can see." : "Off. Give whatever feels right for them."}
            checked={value.hasBudget}
            onChange={(hasBudget) => set({ hasBudget })}
          >
            <TextField
              label="Budget per gift, in pesos"
              inputMode="numeric"
              value={value.budget}
              onChange={(e) => set({ budget: e.target.value.replace(/\D/g, "").slice(0, 6) })}
            />
          </Toggle>
          <Toggle
            label="Wishlists"
            hint={
              value.wishlists ? "People can add up to three ideas, or none." : "Off. Santas come up with it themselves."
            }
            checked={value.wishlists}
            onChange={(wishlists) => set({ wishlists })}
          />
          <Toggle
            label="Hints and guesses"
            hint={
              value.hasWeek
                ? "Guessing Week: one hint and one guess a day, with points."
                : "Off. Just draw, give and reveal."
            }
            checked={value.hasWeek}
            onChange={(hasWeek) => set({ hasWeek })}
          >
            <SelectField
              label="How many days"
              value={value.hulaDays}
              onChange={(e) => set({ hulaDays: Number(e.target.value) })}
              hint={weekHint(value)}
            >
              {Array.from({ length: LIMITS.maxHulaDays }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i === 0 ? "1 day" : `${i + 1} days`}
                </option>
              ))}
            </SelectField>
          </Toggle>
        </div>
      </fieldset>

      <SelectField
        label="Time zone"
        hint="Each new day starts at midnight here."
        value={value.timezone}
        onChange={(e) => set({ timezone: e.target.value })}
      >
        {!isListed ? <option value={value.timezone}>{value.timezone}</option> : null}
        {ZONES.map(([zone, label]) => (
          <option key={zone} value={zone}>
            {label}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
