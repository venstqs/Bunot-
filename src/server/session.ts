import "server-only";
import { jwtVerify, SignJWT } from "jose";
import type { Sql } from "./db";
import { fail } from "./errors";
import { roomById, type PlayerRow, type RoomRow } from "./room-data";
import { keyedHash, signingKey } from "./secrets";

const COOKIE = "bunot_session";
const MAX_AGE_S = 90 * 86_400;

export type Session = {
  /** Who is playing on this phone right now. */
  player: PlayerRow;
  /** Who typed the PIN: the same person, or the grown-up playing for a kid. */
  actor: PlayerRow;
  room: RoomRow;
};

/** Changes whenever the PIN does, so a PIN reset signs every old phone out. */
const pinMark = (pinHash: string) => keyedHash("pin-mark", pinHash).slice(0, 24);

const cookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax` +
  (process.env.VERCEL ? "; Secure" : "");

export const clearedCookie = () => cookie("", 0);

export async function sessionCookie(playerId: string, actorId: string, pinHash: string) {
  const token = await new SignJWT({ act: actorId, pin: pinMark(pinHash) })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(playerId)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(signingKey());
  return cookie(token, MAX_AGE_S);
}

function readCookie(req: Request): string | undefined {
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const [name, value] = part.trim().split("=");
    if (name === COOKIE) return value;
  }
  return undefined;
}

async function findSession(q: Sql, req: Request): Promise<Session | null> {
  const token = readCookie(req);
  if (!token) return null;
  const claims = await jwtVerify(token, signingKey(), { algorithms: ["HS256"] }).then(
    ({ payload }) => ({ playerId: payload.sub, actorId: payload.act, mark: payload.pin }),
    () => null,
  );
  if (!claims) return null;
  const { rows } = await q.query<PlayerRow>("select * from players where id = any($1::uuid[])", [
    [claims.playerId, claims.actorId],
  ]);
  const player = rows.find((p) => p.id === claims.playerId);
  const actor = rows.find((p) => p.id === claims.actorId);
  if (!player || !actor?.pin_hash || pinMark(actor.pin_hash) !== claims.mark) return null;
  if (player.id !== actor.id && player.managed_by !== actor.id) return null;
  const room = await roomById(q, player.room_id);
  return room && { player, actor, room };
}

/** With `code`, the session must belong to that room. */
export async function requireSession(q: Sql, req: Request, code?: string): Promise<Session> {
  const session = await findSession(q, req);
  if (!session) fail("unauthorized", "Please log in first.");
  if (code !== undefined && session.room.code !== code) {
    fail("unauthorized", "Please log in to this room first.");
  }
  return session;
}

/** Judged by who typed the PIN, so an organizer playing as a kid can still run the room. */
export async function requireOrganizer(q: Sql, req: Request, code: string): Promise<Session> {
  const session = await requireSession(q, req, code);
  if (!session.actor.is_organizer) fail("forbidden", "Only the organizer can do that.");
  return session;
}
