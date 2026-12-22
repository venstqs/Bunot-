import "server-only";
import { timingSafeEqual } from "node:crypto";
import { Id } from "@/lib/contract";
import type { Sql } from "./db";
import { fail } from "./errors";
import type { Context } from "./handle";
import { ping } from "./realtime";
import { during, lockRoomRow, playersOf, roomById, toRef, type RoomRow } from "./room-data";
import { requireOrganizer, requireSession } from "./session";

/** Each room gets its own order of prompts, and everyone in it the same prompt each day. */
async function promptFor(q: Sql, room: RoomRow) {
  const { rows } = await q.query<{ id: string; text_en: string; text_tl: string }>(
    `select id, text_en, text_tl from prompts where active
     order by md5(id::text || $1) offset ($2::int - 1) % (select count(*) from prompts where active) limit 1`,
    [room.id, room.hula_day],
  );
  const prompt = rows[0]!;
  return { id: prompt.id, textEn: prompt.text_en, textTl: prompt.text_tl };
}

export async function getHula({ req, db }: Context<"getHula">) {
  const { room, player } = await requireSession(db, req);
  during(room, "hula");
  const received = await db.query<{ day: number; hidden: boolean; text: string }>(
    "select day, hidden, text from hints where room_id = $1 and receiver_id = $2 order by day",
    [room.id, player.id],
  );
  const sent = await db.query<{ text: string }>(
    "select text from hints where room_id = $1 and giver_id = $2 and day = $3",
    [room.id, player.id, room.hula_day],
  );
  const guess = await db.query<{ guessed_santa_id: string }>(
    "select guessed_santa_id from guesses where room_id = $1 and guesser_id = $2 and day = $3",
    [room.id, player.id, room.hula_day],
  );
  const others = (await playersOf(db, room.id)).filter((p) => p.id !== player.id).map(toRef);
  return {
    day: room.hula_day,
    totalDays: room.hula_days,
    prompt: await promptFor(db, room),
    hintsReceived: received.rows.map(({ day, hidden, text }) =>
      hidden ? { day, hidden: true as const } : { day, hidden: false as const, text },
    ),
    myHintToday: sent.rows[0]?.text ?? null,
    myGuessToday: others.find((p) => p.id === guess.rows[0]?.guessed_santa_id) ?? null,
    guessCandidates: others,
  };
}

export async function sendHint({ req, db, body }: Context<"sendHint">) {
  const { room: seen, player } = await requireSession(db, req);
  const day = await db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    during(room, "hula");
    const { rows } = await q.query(
      `insert into hints (room_id, giver_id, receiver_id, day, prompt_id, text)
       select room_id, giver_id, receiver_id, $3, $4, $5 from assignments
       where room_id = $1 and giver_id = $2
       on conflict (room_id, giver_id, day) do nothing returning day`,
      [room.id, player.id, room.hula_day, (await promptFor(q, room)).id, body.text],
    );
    if (rows.length === 0) fail("already_done", "You already sent today's hint.");
    return room.hula_day;
  });
  ping(seen.code, "room-updated");
  return { day, text: body.text };
}

export async function setGuess({ req, db, body }: Context<"setGuess">) {
  const { room: seen, player } = await requireSession(db, req);
  if (body.playerId === player.id) fail("bad_request", "You cannot be your own Santa.");
  return db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    during(room, "hula");
    const guess = (await playersOf(q, room.id)).find((p) => p.id === body.playerId);
    if (!guess) fail("not_found", "That player is not in this room.");
    const { rows } = await q.query(
      `insert into guesses (room_id, guesser_id, guessed_santa_id, day) values ($1, $2, $3, $4)
       on conflict (room_id, guesser_id, day) do nothing returning day`,
      [room.id, player.id, guess.id, room.hula_day],
    );
    if (rows.length === 0) fail("already_done", "You already guessed today.");
    return { day: room.hula_day, guess: toRef(guess) };
  });
}

type HintRow = { id: string; day: number; text: string; hidden: boolean };

export async function listHints({ req, db, code }: Context<"listHints">) {
  const { room } = await requireOrganizer(db, req, code);
  // Sorted by text within a day, so the order says nothing about who wrote what.
  const { rows } = await db.query<HintRow>(
    "select id, day, text, hidden from hints where room_id = $1 order by day desc, text, id",
    [room.id],
  );
  return { hints: rows };
}

export async function hideHint({ req, db, code, hintId, body }: Context<"hideHint">) {
  const { room } = await requireOrganizer(db, req, code);
  const { rows } = await db.query<HintRow>(
    "update hints set hidden = $3 where room_id = $1 and id::text = $2 returning id, day, text, hidden",
    [room.id, Id.safeParse(hintId).data ?? "", body.hidden],
  );
  if (!rows[0]) fail("not_found", "That hint does not exist.");
  ping(code, "room-updated");
  return rows[0];
}

/** Daily: opens the next Hula day everywhere, and deletes rooms 60 days after their exchange. */
export async function cronHula({ req, db }: Context<"cronHula">) {
  const secret = process.env.CRON_SECRET;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    fail("unauthorized", "Only the scheduler can call this.");
  }
  await db.query("delete from rooms where delete_after < now()");
  await db.query("delete from rate_limits where window_start < now() - interval '1 day'");
  const { rows } = await db.query<{ id: string; hula_day: number }>(
    "select id, hula_day from rooms where status in ('drawn', 'hula')",
  );
  let roomsAdvanced = 0;
  let roomsFailed = 0;
  for (const { id, hula_day } of rows) {
    try {
      // Loading a room is what opens its day.
      const room = await roomById(db, id);
      if (room && room.hula_day > hula_day) {
        roomsAdvanced += 1;
        ping(room.code, "room-updated");
      }
    } catch (error) {
      roomsFailed += 1;
      console.error("cron room failed", id, (error as Error).message);
    }
  }
  return { roomsAdvanced, roomsFailed };
}
