/**
 * Today's calendar date (YYYY-MM-DD) in a timezone. Asked for part by part, because browsers disagree
 * on how to write a whole one: iPhones on iOS 16 give Canada's as 12/24/2026, not 2026-12-24.
 */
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
