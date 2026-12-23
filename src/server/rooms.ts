import "server-only";
import { LIMITS } from "@/lib/contract";
import { daysBetween, fitHulaDays, localToday } from "./dates";
import type { Sql } from "./db";
import { draw, randomInt } from "./draw";
import { fail } from "./errors";
import type { Context } from "./handle";
import { rateLimit } from "./limits";
import { meReply } from "./me";
import { ping } from "./realtime";
import {
  during,
  lockRoomRow,
  playersOf,
  roomByCode,
  toRoom,
  toSummary,
  type PlayerRow,
  type RoomRow,
} from "./room-data";
import { checkPin, hashPin, keyedHash } from "./secrets";
import { requireOrganizer, sessionCookie } from "./session";

const KEEP_DAYS = 60;
const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const newCode = () =>
  Array.from({ length: 5 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");

function checkExchangeDate(date: string, timezone: string) {
  const days = daysBetween(localToday(timezone), date);
  if (days < 0) fail("bad_request", "The exchange date has already passed.");
  if (days > 366) fail("bad_request", "Pick an exchange date within a year.");
}

const pairKey = (a: string, b: string) => (a < b ? `${a} ${b}` : `${b} ${a}`);

async function saveBlockedPairs(q: Sql, roomId: string, pairs: [string, string][]) {
  await q.query("delete from blocked_pairs where room_id = $1", [roomId]);
  const unique = [...new Set(pairs.map(([a, b]) => pairKey(a, b)))].map((k) => k.split(" "));
  await q.query(
    `insert into blocked_pairs (room_id, player_a, player_b)
     select $1, a, b from unnest($2::uuid[], $3::uuid[]) as t (a, b)`,
    [roomId, unique.map((p) => p[0]), unique.map((p) => p[1])],
  );
}

async function blockedPairsOf(q: Sql, roomId: string) {
  const { rows } = await q.query<{ player_a: string; player_b: string }>(
    "select player_a, player_b from blocked_pairs where room_id = $1 order by player_a, player_b",
    [roomId],
  );
  return rows.map((r) => ({ playerA: r.player_a, playerB: r.player_b }));
}

export async function createRoom({ req, db, body, setCookie }: Context<"createRoom">) {
  await rateLimit(db, req, "createRoom");
  checkExchangeDate(body.exchangeDate, body.timezone);
  const pinHash = await hashPin(body.organizer.pin);
  const { room, players, organizer } = await db.tx(async (q) => {
    let roomId: string | undefined;
    while (!roomId) {
      const { rows } = await q.query<{ id: string }>(
        `insert into rooms (code, name, budget_php, exchange_date, hula_days, timezone, group_key, wishlists, delete_after)
         values ($1, $2, $3, $4::date, $5, $6, $7, $8, $4::date + ${KEEP_DAYS})
         on conflict (code) do nothing returning id`,
        [
          newCode(),
          body.name,
          body.budgetPhp,
          body.exchangeDate,
          body.hulaDays,
          body.timezone,
          body.familyKey ?? crypto.randomUUID(),
          body.wishlists,
        ],
      );
      roomId = rows[0]?.id;
    }
    await q.query(
      "insert into players (room_id, display_name, pin_hash, is_organizer, household) values ($1, $2, $3, true, $4)",
      [roomId, body.organizer.displayName, pinHash, body.organizer.household],
    );
    await addPlayers(q, roomId, body.players);
    const players = await playersOf(q, roomId);
    const idOf = (name: string) =>
      players.find((p) => p.display_name.toLowerCase() === name.toLowerCase())!.id;
    await saveBlockedPairs(q, roomId, body.blockedPairs.map(([a, b]) => [idOf(a), idOf(b)]));
    return { room: await lockRoomRow(q, roomId), players, organizer: players[0]! };
  });
  setCookie(await sessionCookie(organizer.id, organizer.id, pinHash));
  return meReply(db, { room, player: organizer, actor: organizer }, players);
}

type NewPlayer = { displayName: string; isKid: boolean; household?: number | null };

async function addPlayers(q: Sql, roomId: string, players: NewPlayer[]) {
  await q.query(
    `insert into players (room_id, display_name, is_kid, household)
     select $1, name, kid, home from unnest($2::text[], $3::boolean[], $4::smallint[]) as t (name, kid, home)`,
    [
      roomId,
      players.map((p) => p.displayName),
      players.map((p) => p.isKid),
      players.map((p) => p.household ?? null),
    ],
  );
}

export async function getRoom({ req, db, code }: Context<"getRoom">) {
  await rateLimit(db, req, "getRoom");
  const room = await roomByCode(db, code);
  return toRoom(room, await playersOf(db, room.id));
}

export async function login({ req, db, code, body, setCookie }: Context<"login">) {
  await rateLimit(db, req, "login");
  const room = await roomByCode(db, code);
  // The row stays locked while the PIN is checked, so parallel guesses count one by one.
  // Failures are returned, not thrown: throwing would undo the count.
  const result = await db.tx(async (q) => {
    const { rows } = await q.query<PlayerRow>(
      "select * from players where id = $1 and room_id = $2 for update",
      [body.playerId, room.id],
    );
    const player = rows[0] ?? fail("not_found", "That player is not in this room.");
    const now = Date.now();
    if (player.locked_until && player.locked_until.getTime() > now) {
      return { lockedUntil: player.locked_until, isOrganizer: player.is_organizer };
    }
    if (player.pin_hash === null) {
      if (player.managed_by) {
        fail("forbidden", "A grown-up plays for this name. They log in as themselves, then switch.");
      }
      const pinHash = await hashPin(body.pin);
      await q.query(
        "update players set pin_hash = $2, failed_pin_count = 0, locked_until = null where id = $1",
        [player.id, pinHash],
      );
      return { player: { ...player, pin_hash: pinHash }, joined: true };
    }
    if (await checkPin(player.pin_hash, body.pin)) {
      await q.query(
        "update players set failed_pin_count = 0, locked_until = null where id = $1",
        [player.id],
      );
      return { player, joined: false };
    }
    // An expired lock starts a fresh count.
    const failed = (player.locked_until ? 0 : player.failed_pin_count) + 1;
    const locks = failed >= LIMITS.pinAttempts;
    await q.query("update players set failed_pin_count = $2, locked_until = $3 where id = $1", [
      player.id,
      failed,
      locks ? new Date(now + LIMITS.pinLockMinutes * 60_000).toISOString() : null,
    ]);
    return { attemptsLeft: LIMITS.pinAttempts - failed };
  });
  if ("lockedUntil" in result) {
    const orAsk = result.isOrganizer ? "" : " or ask the organizer to reset it";
    fail("pin_locked", `Too many wrong tries. Wait 15 minutes${orAsk}.`, {
      lockedUntil: result.lockedUntil!.toISOString(),
    });
  }
  if ("attemptsLeft" in result) {
    fail("wrong_pin", "That PIN is not right.", { attemptsLeft: result.attemptsLeft! });
  }
  const { player } = result;
  if (result.joined) ping(room.code, "room-updated");
  setCookie(await sessionCookie(player.id, player.id, player.pin_hash!));
  return meReply(db, { room, player, actor: player });
}

async function settingsReply(q: Sql, room: RoomRow) {
  const players = await playersOf(q, room.id);
  const { rows } = await q.query<{ player_id: string }>(
    `select distinct w.player_id from wishlist_items w join players p on p.id = w.player_id
     where p.room_id = $1`,
    [room.id],
  );
  const wished = new Set(rows.map((r) => r.player_id));
  return {
    room: toRoom(room, players),
    blockedPairs: await blockedPairsOf(q, room.id),
    familyKey: room.group_key,
    players: players.map((p) => ({
      ...toSummary(p),
      managedBy: p.managed_by,
      household: p.household,
      pinLockedUntil:
        p.locked_until && p.locked_until.getTime() > Date.now() ? p.locked_until.toISOString() : null,
      hasWishlist: wished.has(p.id),
    })),
  };
}

export async function getSettings({ req, db, code }: Context<"getSettings">) {
  const { room } = await requireOrganizer(db, req, code);
  return settingsReply(db, room);
}

const ANY_TIME = ["name", "resetPinPlayerIds", "myPin"];

export async function updateRoom({ req, db, code, body, setCookie }: Context<"updateRoom">) {
  const { room: seen, actor, player } = await requireOrganizer(db, req, code);
  if (body.myPin) await rateLimit(db, req, "login");
  // Slow on purpose, so it is done before the room is locked.
  const myPinHash = body.myPin && (await hashPin(body.myPin));
  const reply = await db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    if (!Object.keys(body).every((key) => ANY_TIME.includes(key))) during(room, "setup", "joining");

    const timezone = body.timezone ?? room.timezone;
    const exchangeDate = body.exchangeDate ?? room.exchange_date;
    if (body.exchangeDate || body.timezone) checkExchangeDate(exchangeDate, timezone);
    await q.query(
      `update rooms set name = $2, budget_php = $3, exchange_date = $4::date, hula_days = $5,
         timezone = $6, status = $7, wishlists = $8, delete_after = $4::date + ${KEEP_DAYS} where id = $1`,
      [
        room.id,
        body.name ?? room.name,
        body.budgetPhp === undefined ? room.budget_php : body.budgetPhp,
        exchangeDate,
        body.hulaDays ?? room.hula_days,
        timezone,
        body.status ?? room.status,
        body.wishlists ?? room.wishlists,
      ],
    );

    const before = await playersOf(q, room.id);
    const find = (id: string) =>
      before.find((p) => p.id === id) ?? fail("not_found", "That player is not in this room.");
    for (const id of body.removePlayerIds ?? []) {
      if (find(id).is_organizer) fail("bad_request", "The organizer cannot be removed.");
    }
    if (body.removePlayerIds) {
      await q.query("delete from players where room_id = $1 and id = any($2::uuid[])", [
        room.id,
        body.removePlayerIds,
      ]);
    }
    for (const change of body.updatePlayers ?? []) {
      const old = find(change.id);
      const isKid = change.isKid ?? old.is_kid;
      const managedBy = isKid ? (change.managedBy === undefined ? old.managed_by : change.managedBy) : null;
      if (isKid && old.is_organizer) fail("bad_request", "The organizer cannot be a kid.");
      await q.query(
        "update players set display_name = $2, is_kid = $3, managed_by = $4, household = $5 where id = $1",
        [
          old.id,
          change.displayName ?? old.display_name,
          isKid,
          managedBy,
          change.household === undefined ? old.household : change.household,
        ],
      );
    }
    if (body.addPlayers) await addPlayers(q, room.id, body.addPlayers);

    const after = await playersOf(q, room.id);
    if (after.length > LIMITS.maxPlayers) {
      fail("bad_request", `A room holds up to ${LIMITS.maxPlayers} players.`);
    }
    for (const kid of after) {
      const grownUp = kid.managed_by && after.find((p) => p.id === kid.managed_by);
      if (grownUp && grownUp.is_kid) fail("bad_request", "Only a grown-up can play for a kid.");
    }
    if (body.blockedPairs) {
      const ids = new Set(after.map((p) => p.id));
      if (body.blockedPairs.some((p) => !ids.has(p.playerA) || !ids.has(p.playerB))) {
        fail("bad_request", "A pair names someone who is not in this room.");
      }
      await saveBlockedPairs(q, room.id, body.blockedPairs.map((p) => [p.playerA, p.playerB]));
    }
    if (body.resetPinPlayerIds?.includes(actor.id)) {
      // Clearing it would let anyone with the link become the organizer.
      fail("bad_request", "You cannot reset your own PIN.");
    }
    for (const id of body.resetPinPlayerIds ?? []) find(id);
    await q.query(
      `update players set pin_hash = null, failed_pin_count = 0, locked_until = null
       where room_id = $1 and id = any($2::uuid[])`,
      [room.id, body.resetPinPlayerIds ?? []],
    );
    if (myPinHash) {
      await q.query(
        "update players set pin_hash = $2, failed_pin_count = 0, locked_until = null where id = $1",
        [actor.id, myPinHash],
      );
    }
    return settingsReply(q, await lockRoomRow(q, room.id));
  }).catch((error: unknown) => {
    const { code: pgCode, constraint } = error as { code?: string; constraint?: string };
    if (pgCode === "23505" && constraint === "players_name_idx") {
      fail("bad_request", "Two people cannot have the same name. Add a last initial.");
    }
    throw error;
  });
  // This phone stays in. The organizer's other ones still carry the old PIN's mark, so they are out.
  if (myPinHash) setCookie(await sessionCookie(player.id, actor.id, myPinHash));
  ping(code, "room-updated");
  return reply;
}

export async function lockRoom({ req, db, code }: Context<"lockRoom">) {
  const { room: seen } = await requireOrganizer(db, req, code);
  const reply = await db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    during(room, "joining");
    const players = await playersOf(q, room.id);
    if (players.length < LIMITS.minPlayers) {
      fail("draw_impossible", `You need at least ${LIMITS.minPlayers} players to draw names.`);
    }
    const nameKey = (p: PlayerRow) =>
      keyedHash("past-pair", `${room.group_key} ${p.display_name.toLowerCase()}`);
    const keys = new Map(players.map((p) => [p.id, nameKey(p)]));
    const { rows: past } = await q.query<{ giver_key: string; receiver_key: string }>(
      `select giver_key, receiver_key from past_pairs where group_key = $1
       and year = (select max(year) from past_pairs where group_key = $1)`,
      [room.group_key],
    );
    const lastYear = new Set(past.map((p) => `${p.giver_key} ${p.receiver_key}`));
    const blocked = new Set(
      (await blockedPairsOf(q, room.id)).map((p) => pairKey(p.playerA, p.playerB)),
    );
    const homeOf = new Map(players.map((p) => [p.id, p.household]));
    const sameHome = (a: string, b: string) => {
      const home = homeOf.get(a);
      return home != null && home === homeOf.get(b);
    };
    const allowed = (g: string, r: string) => !blocked.has(pairKey(g, r)) && !sameHome(g, r);
    const isNew = (g: string, r: string) => !lastYear.has(`${keys.get(g)} ${keys.get(r)}`);

    const ids = players.map((p) => p.id);
    let result = draw(ids, (g, r) => allowed(g, r) && isNew(g, r));
    // The organizer cannot edit last year, so repeats are allowed when nothing else works.
    // Their own households and blocked pairs always hold.
    if (!result.ok && lastYear.size > 0) result = draw(ids, allowed);
    if (!result.ok) {
      // In a circle, a group can only stay apart when it is at most half of everyone.
      for (const home of new Set(homeOf.values())) {
        const size = players.filter((p) => p.household === home).length;
        if (home !== null && size > players.length / 2) {
          fail(
            "draw_impossible",
            `Household ${home} is ${size} of ${players.length} people, so some of them would have to draw each other. Take someone out of it, or add more people.`,
          );
        }
      }
      const names = players.filter((p) => !result.ok && result.stuck.includes(p.id));
      fail(
        "draw_impossible",
        names.length > 0
          ? `There is no one left for ${names.map((p) => p.display_name).join(", ")} to draw. Loosen the households or pairs to keep apart, then try again.`
          : "These households and pairs leave no way to draw everyone. Loosen one and try again.",
        names.length > 0 ? { playerIds: names.map((p) => p.id) } : {},
      );
    }
    const givers = result.cycle;
    const receivers = givers.map((_, i) => givers[(i + 1) % givers.length]!);
    await q.query(
      `insert into assignments (room_id, giver_id, receiver_id)
       select $1, g, r from unnest($2::uuid[], $3::uuid[]) as t (g, r)`,
      [room.id, givers, receivers],
    );
    await q.query(
      `insert into past_pairs (group_key, year, giver_key, receiver_key)
       select $1, $2, g, r from unnest($3::text[], $4::text[]) as t (g, r)
       on conflict (group_key, year, giver_key) do update set receiver_key = excluded.receiver_key`,
      [
        room.group_key,
        Number(room.exchange_date.slice(0, 4)),
        givers.map((id) => keys.get(id)),
        receivers.map((id) => keys.get(id)),
      ],
    );
    await q.query("update rooms set status = 'drawn', hula_days = $2 where id = $1", [
      room.id,
      fitHulaDays(localToday(room.timezone), room.exchange_date, room.hula_days),
    ]);
    return toRoom(await lockRoomRow(q, room.id), players);
  });
  ping(code, "room-updated");
  return reply;
}
