import "server-only";
import type { WishInput } from "@/lib/contract";
import type { Sql } from "./db";
import { fail } from "./errors";
import type { Context } from "./handle";
import {
  during,
  lockRoomRow,
  playersOf,
  toRef,
  toRoom,
  toSummary,
  type PlayerRow,
} from "./room-data";
import { requireSession, sessionCookie, type Session } from "./session";

async function wishlistOf(q: Sql, playerId: string) {
  const { rows } = await q.query<WishInput & { position: number }>(
    "select title, note, url, position from wishlist_items where player_id = $1 order by position",
    [playerId],
  );
  return rows;
}

export async function meReply(q: Sql, { room, player, actor }: Session, known?: PlayerRow[]) {
  const players = known ?? (await playersOf(q, room.id));
  const { rows } = await q.query<{ seen: boolean | null; liham: string | null }>(
    `select (select revealed_at is not null from assignments where room_id = $1 and giver_id = $2) as seen,
            (select text from lihams where room_id = $1 and giver_id = $2) as liham`,
    [room.id, player.id],
  );
  return {
    // From the fresh list, so someone who just joined shows as joined.
    player: toSummary(players.find((p) => p.id === player.id)!),
    room: toRoom(room, players),
    wishlist: await wishlistOf(q, player.id),
    hasSeenDraw: rows[0]!.seen ?? false,
    liham: rows[0]!.liham,
    canPlayAs: players
      .filter((p) => p.id !== player.id && (p.id === actor.id || p.managed_by === actor.id))
      .map(toRef),
  };
}

export async function getMe({ req, db }: Context<"getMe">) {
  return meReply(db, await requireSession(db, req));
}

export async function switchPlayer({ req, db, body, setCookie }: Context<"switchPlayer">) {
  const session = await requireSession(db, req);
  const { actor, room } = session;
  const players = await playersOf(db, room.id);
  const player = players.find(
    (p) => p.id === body.playerId && (p.id === actor.id || p.managed_by === actor.id),
  );
  if (!player) fail("forbidden", "You can only play for kids you look after.");
  setCookie(await sessionCookie(player.id, actor.id, actor.pin_hash!));
  return meReply(db, { room, actor, player }, players);
}

export async function putWishlist({ req, db, body }: Context<"putWishlist">) {
  const { room: seen, player } = await requireSession(db, req);
  return db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    during(room, "setup", "joining", "drawn", "hula");
    if (!room.wishlists) fail("forbidden", "This room does without wishlists.");
    await q.query("delete from wishlist_items where player_id = $1", [player.id]);
    for (const [i, w] of body.wishes.entries()) {
      await q.query(
        "insert into wishlist_items (player_id, title, note, url, position) values ($1, $2, $3, $4, $5)",
        [player.id, w.title, w.note, w.url, i + 1],
      );
    }
    return { wishlist: await wishlistOf(q, player.id) };
  });
}

/** The only query in the app that turns a giver into their receiver for a screen. */
export async function revealMonito({ req, db }: Context<"revealMonito">) {
  const { room, player } = await requireSession(db, req);
  during(room, "drawn", "hula", "reveal", "done");
  const { rows } = await db.query<PlayerRow>(
    `with mine as (
       update assignments set revealed_at = coalesce(revealed_at, now())
       where room_id = $1 and giver_id = $2 returning receiver_id)
     select p.* from players p join mine on p.id = mine.receiver_id`,
    [room.id, player.id],
  );
  const monito = rows[0]!;
  return {
    monito: { ...toRef(monito), isKid: monito.is_kid },
    // Switched off after someone already wrote one: keep it out of sight.
    wishlist: room.wishlists ? await wishlistOf(db, monito.id) : [],
  };
}

export async function putLiham({ req, db, body }: Context<"putLiham">) {
  const { room: seen, player } = await requireSession(db, req);
  return db.tx(async (q) => {
    during(await lockRoomRow(q, seen.id), "drawn", "hula");
    await q.query(
      `insert into lihams (room_id, giver_id, receiver_id, text)
       select room_id, giver_id, receiver_id, $3 from assignments where room_id = $1 and giver_id = $2
       on conflict (room_id, giver_id) do update set text = excluded.text, updated_at = now()`,
      [seen.id, player.id, body.text],
    );
    return { text: body.text };
  });
}
