import "server-only";
import type { PlayerRef, PlayerSummary, RoomStatus, RoomSummary } from "@/lib/contract";
import type { Sql } from "./db";
import { hulaDayOn, localToday } from "./dates";
import { fail } from "./errors";

export type RoomRow = {
  id: string;
  code: string;
  name: string;
  budget_php: number | null;
  wishlists: boolean;
  exchange_date: string;
  hula_days: number;
  hula_day: number;
  status: RoomStatus;
  timezone: string;
  group_key: string;
};
export type PlayerRow = {
  id: string;
  room_id: string;
  display_name: string;
  pin_hash: string | null;
  is_organizer: boolean;
  is_kid: boolean;
  managed_by: string | null;
  household: number | null;
  failed_pin_count: number;
  locked_until: Date | null;
};

/**
 * Every read of a room goes through here, so its Hula day is right for the room's own timezone
 * even if the daily job is late or missed.
 */
async function load(q: Sql, where: "id" | "code", value: string, lock = false) {
  const { rows } = await q.query<RoomRow>(
    `select id, code, name, budget_php, wishlists, exchange_date::text as exchange_date, hula_days, hula_day,
            status, timezone, group_key
     from rooms where ${where} = $1${lock ? " for update" : ""}`,
    [value],
  );
  return rows[0] ? openHulaDay(q, rows[0]) : null;
}
export const roomById = (q: Sql, id: string) => load(q, "id", id);
export const roomByCode = async (q: Sql, code: string) =>
  (await load(q, "code", code)) ?? fail("not_found", "No room has that code.");
/** Holds the room until the transaction ends, so two people cannot change it at once. */
export const lockRoomRow = async (q: Sql, id: string) =>
  (await load(q, "id", id, true)) ?? fail("not_found", "That room no longer exists.");

/** Moves a drawn room into Hula Week, or on to the next day. Never backwards. */
async function openHulaDay(q: Sql, room: RoomRow): Promise<RoomRow> {
  if (room.status !== "drawn" && room.status !== "hula") return room;
  const day = hulaDayOn(localToday(room.timezone), room.exchange_date, room.hula_days);
  if (day <= room.hula_day) return room;
  await q.query(
    `update rooms set status = 'hula', hula_day = $2
     where id = $1 and status in ('drawn', 'hula') and hula_day < $2`,
    [room.id, day],
  );
  return { ...room, status: "hula", hula_day: day };
}

export async function playersOf(q: Sql, roomId: string): Promise<PlayerRow[]> {
  const { rows } = await q.query<PlayerRow>(
    `select * from players where room_id = $1
     order by is_organizer desc, created_at, lower(display_name)`,
    [roomId],
  );
  return rows;
}

export const toRef = (p: PlayerRow): PlayerRef => ({ id: p.id, displayName: p.display_name });
export const toSummary = (p: PlayerRow): PlayerSummary => ({
  ...toRef(p),
  isOrganizer: p.is_organizer,
  isKid: p.is_kid,
  // A kid with a grown-up playing for them has nothing left to do to join.
  hasJoined: p.pin_hash !== null || p.managed_by !== null,
});
export const toRoom = (r: RoomRow, players: PlayerRow[]): RoomSummary => ({
  code: r.code,
  name: r.name,
  budgetPhp: r.budget_php,
  wishlists: r.wishlists,
  exchangeDate: r.exchange_date,
  hulaDays: r.hula_days,
  timezone: r.timezone,
  status: r.status,
  players: players.map(toSummary),
});

const STATUS_MESSAGE: Record<RoomStatus, string> = {
  setup: "The room is still being set up.",
  joining: "Names have not been drawn yet.",
  drawn: "Names are drawn, and Guessing Week has not started yet.",
  hula: "Guessing Week has already started.",
  reveal: "Reveal Night has already started.",
  done: "This room is finished.",
};
export function during(room: RoomRow, ...allowed: RoomStatus[]) {
  if (!allowed.includes(room.status)) fail("wrong_status", STATUS_MESSAGE[room.status]);
}
