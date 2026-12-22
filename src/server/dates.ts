import "server-only";

/** Today's calendar date (YYYY-MM-DD) in a timezone. */
export function localToday(timezone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Whole days from one calendar date to another. Pure date math: UTC here is only a ruler. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * The open Hula day, or 0 before the week starts. The week is the `hulaDays` days before the
 * exchange; 0 of them means there is no week. Its last day stays open until the organizer starts Reveal Night.
 */
export function hulaDayOn(today: string, exchangeDate: string, hulaDays: number): number {
  const day = hulaDays - daysBetween(today, exchangeDate) + 1;
  return Math.min(Math.max(day, 0), hulaDays);
}

/** A room drawn late gets a shorter week that starts today, never one with missed days. 0 stays 0. */
export function fitHulaDays(today: string, exchangeDate: string, hulaDays: number): number {
  return Math.min(hulaDays, Math.max(1, daysBetween(today, exchangeDate)));
}
