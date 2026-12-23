import type { RoomStatus } from "@/lib/contract";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatPhp(amount: number): string {
  return `₱${new Intl.NumberFormat("en-PH").format(amount)}`;
}

/**
 * Formats a calendar date ("YYYY-MM-DD") without passing it through `new Date()`,
 * preventing timezone shifts across regions.
 */
export function formatLocalDate(localDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(localDate.trim());
  if (!match) return localDate;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const month = MONTHS[monthIndex];
  if (!month || day < 1 || day > 31) return localDate;
  return `${month} ${day}, ${year}`;
}

/** "₱500 budget, gifts on Dec 24, 2026", without the budget when there is none. */
export function roomLine(room: { budgetPhp: number | null; exchangeDate: string }): string {
  const date = formatLocalDate(room.exchangeDate);
  return room.budgetPhp === null ? `Gifts on ${date}` : `${formatPhp(room.budgetPhp)} budget, gifts on ${date}`;
}

/** Nights left until a date, counted in the room's own timezone. Negative once it has passed. */
export function sleepsUntil(date: string, timezone: string, now = new Date()): number {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(now);
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

/** Moves a calendar date by whole days. UTC is only a ruler here, so nothing can shift. */
export function addDays(localDate: string, days: number): string {
  return new Date(Date.parse(`${localDate}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Returns up to 2 uppercase initials; treats hyphens as word breaks cleanly. */
export function getInitials(displayName: string): string {
  const parts = displayName
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`.toUpperCase();
}

export const ROOM_STATUS_LABEL: Record<RoomStatus, string> = {
  setup: "Setting up",
  joining: "Joining open",
  drawn: "Names drawn",
  hula: "Guessing Week",
  reveal: "Reveal Night",
  done: "Finished",
};
