import "server-only";
import type { PlayerRef, RevealStep } from "@/lib/contract";
import type { Sql } from "./db";
import { randomInt } from "./draw";
import { fail } from "./errors";
import type { Context } from "./handle";
import { ping } from "./realtime";
import { during, lockRoomRow, playersOf, toRef, type RoomRow } from "./room-data";
import { finalGuess, score, type Guess, type Score } from "./scoring";
import { requireOrganizer, requireSession } from "./session";

const STEPS: RevealStep[] = ["guess", "santa", "liham"];
/** `player_order` is the gift chain. It never leaves this file. */
type StateRow = { player_order: string[]; position: number; step: RevealStep };

async function stateOf(q: Sql, roomId: string): Promise<StateRow | null> {
  const { rows } = await q.query<StateRow>(
    "select player_order::text[] as player_order, position, step from reveal_state where room_id = $1",
    [roomId],
  );
  return rows[0] ?? null;
}

async function santasOf(q: Sql, roomId: string): Promise<Map<string, string>> {
  const { rows } = await q.query<{ giver_id: string; receiver_id: string }>(
    "select giver_id, receiver_id from assignments where room_id = $1",
    [roomId],
  );
  return new Map(rows.map((r) => [r.receiver_id, r.giver_id]));
}

async function guessesOf(q: Sql, roomId: string): Promise<Guess[]> {
  const { rows } = await q.query<{ guesser_id: string; guessed_santa_id: string; day: number }>(
    "select guesser_id, guessed_santa_id, day from guesses where room_id = $1",
    [roomId],
  );
  return rows.map((r) => ({ guesserId: r.guesser_id, santaId: r.guessed_santa_id, day: r.day }));
}

async function lihamBy(q: Sql, roomId: string, giverId: string): Promise<string | null> {
  const { rows } = await q.query<{ text: string }>(
    "select text from lihams where room_id = $1 and giver_id = $2",
    [roomId, giverId],
  );
  return rows[0]?.text ?? null;
}

const refsOf = async (q: Sql, roomId: string) =>
  new Map((await playersOf(q, roomId)).map((p): [string, PlayerRef] => [p.id, toRef(p)]));

/** Builds only what the current step may show; later secrets are not even read. */
async function revealReply(q: Sql, room: RoomRow) {
  const refs = await refsOf(q, room.id);
  const total = refs.size;
  if (room.status === "done") return { phase: "finished" as const, total };
  const state = room.status === "reveal" ? await stateOf(q, room.id) : null;
  if (!state) return { phase: "not_started" as const, total };

  const id = state.player_order[state.position]!;
  const guess = finalGuess(await guessesOf(q, room.id), id);
  const base = {
    index: state.position,
    player: refs.get(id)!,
    finalGuess: guess ? refs.get(guess)! : null,
  };
  const inProgress = { phase: "in_progress" as const, total };
  if (state.step === "guess") return { ...inProgress, card: { step: "guess" as const, ...base } };

  const santa = (await santasOf(q, room.id)).get(id)!;
  const known = { ...base, santa: refs.get(santa)!, guessedRight: guess === santa };
  if (state.step === "santa") return { ...inProgress, card: { step: "santa" as const, ...known } };
  return {
    ...inProgress,
    card: { step: "liham" as const, ...known, liham: await lihamBy(q, room.id, santa) },
  };
}

export async function getReveal({ req, db, code }: Context<"getReveal">) {
  const { room } = await requireSession(db, req, code);
  return revealReply(db, room);
}

export async function nextReveal({ req, db, code, body }: Context<"nextReveal">) {
  const { room: seen } = await requireOrganizer(db, req, code);
  const reply = await db.tx(async (q) => {
    const room = await lockRoomRow(q, seen.id);
    // Without a Guessing Week, the night follows the draw directly.
    during(room, room.hula_days > 0 ? "hula" : "drawn", "reveal");
    const at = await stateOf(q, room.id);
    if (body.from?.index !== at?.position || body.from?.step !== at?.step) {
      fail("stale", "The reveal has already moved on.");
    }
    if (!at) {
      // Walks from each player to their Santa, so the next card is that Santa's own.
      const santas = await santasOf(q, room.id);
      const order = [[...santas.keys()][randomInt(santas.size)]!];
      while (order.length < santas.size) order.push(santas.get(order.at(-1)!)!);
      await q.query("insert into reveal_state (room_id, player_order) values ($1, $2::uuid[])", [
        room.id,
        order,
      ]);
      await q.query("update rooms set status = 'reveal' where id = $1", [room.id]);
    } else if (at.step === "liham" && at.position + 1 === at.player_order.length) {
      await q.query("update rooms set status = 'done' where id = $1", [room.id]);
    } else {
      const isLastStep = at.step === "liham";
      await q.query("update reveal_state set position = $2, step = $3 where room_id = $1", [
        room.id,
        isLastStep ? at.position + 1 : at.position,
        isLastStep ? "guess" : STEPS[STEPS.indexOf(at.step) + 1],
      ]);
    }
    return revealReply(q, await lockRoomRow(q, room.id));
  });
  ping(code, "reveal-step");
  return reply;
}

export async function getLeaderboard({ req, db, code }: Context<"getLeaderboard">) {
  const { room } = await requireSession(db, req, code);
  during(room, "reveal", "done");
  const state = (await stateOf(db, room.id))!;
  const isFinal = room.status === "done";
  // A card counts from the moment its Santa is on screen.
  const shown = isFinal ? state.player_order.length : state.position + (state.step === "guess" ? 0 : 1);
  const refs = await refsOf(db, room.id);
  const hints = await db.query<{ giver_id: string; day: number }>(
    "select giver_id, day from hints where room_id = $1",
    [room.id],
  );
  const scores = score({
    playerIds: [...refs.keys()],
    shown: state.player_order.slice(0, shown),
    santaOf: await santasOf(db, room.id),
    guesses: await guessesOf(db, room.id),
    hints: hints.rows.map((h) => ({ giverId: h.giver_id, day: h.day })),
    hulaDays: room.hula_days,
  });
  const entries = [...scores]
    .map(([id, s]) => ({
      player: refs.get(id)!,
      total: s.detective + s.ninja + s.consistent,
      ...s,
    }))
    .sort((a, b) => b.total - a.total || a.player.displayName.localeCompare(b.player.displayName));
  const top = (key: keyof Score) => {
    const best = Math.max(...entries.map((e) => e[key]));
    return best > 0 ? entries.filter((e) => e[key] === best).map((e) => e.player) : [];
  };
  return {
    isFinal,
    entries,
    awards: isFinal
      ? {
          bestDetective: top("detective"),
          ninjaSanta: top("ninja"),
          consistentSanta: top("consistent"),
        }
      : null,
  };
}

/** After the night is over: your own Santa and their letter, to keep. */
export async function getKeepsake({ req, db }: Context<"getKeepsake">) {
  const { room, player } = await requireSession(db, req);
  during(room, "done");
  const refs = await refsOf(db, room.id);
  const santa = (await santasOf(db, room.id)).get(player.id)!;
  const guess = finalGuess(await guessesOf(db, room.id), player.id);
  return {
    santa: refs.get(santa)!,
    finalGuess: guess ? refs.get(guess)! : null,
    guessedRight: guess === santa,
    liham: await lihamBy(db, room.id, santa),
  };
}
