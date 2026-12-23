import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as cron } from "@/app/api/cron/hula/route";
import { POST as logoutRoute } from "@/app/api/logout/route";
import { POST as guessRoute } from "@/app/api/me/guess/route";
import { POST as hintRoute } from "@/app/api/me/hint/route";
import { GET as hulaRoute } from "@/app/api/me/hula/route";
import { GET as keepsakeRoute } from "@/app/api/me/keepsake/route";
import { PUT as lihamRoute } from "@/app/api/me/liham/route";
import { POST as monitoRoute } from "@/app/api/me/reveal/route";
import { GET as meRoute } from "@/app/api/me/route";
import { POST as switchRoute } from "@/app/api/me/switch/route";
import { PUT as wishlistRoute } from "@/app/api/me/wishlist/route";
import { PATCH as hideRoute } from "@/app/api/rooms/[code]/hints/[hintId]/route";
import { GET as hintsRoute } from "@/app/api/rooms/[code]/hints/route";
import { GET as boardRoute } from "@/app/api/rooms/[code]/leaderboard/route";
import { POST as lockRoute } from "@/app/api/rooms/[code]/lock/route";
import { POST as loginRoute } from "@/app/api/rooms/[code]/login/route";
import { POST as nextRoute } from "@/app/api/rooms/[code]/reveal/next/route";
import { GET as revealRoute } from "@/app/api/rooms/[code]/reveal/route";
import { GET as roomRoute, PATCH as patchRoute } from "@/app/api/rooms/[code]/route";
import { GET as settingsRoute } from "@/app/api/rooms/[code]/settings/route";
import { POST as createRoute } from "@/app/api/rooms/route";
import { createApiClient, ApiRequestError, type PathParams, type Transport } from "@/lib/api-client";
import { ErrorReply, routes, type RevealState, type RouteName } from "@/lib/contract";
import { setDb, type Db } from "@/server/db";
import { openLocalDb } from "@/server/local-db";

type Handler = (req: Request, route: { params: Promise<PathParams> }) => Promise<Response>;
const handlers: Partial<Record<RouteName, Handler>> = {
  createRoom: createRoute, getRoom: roomRoute, login: loginRoute, logout: logoutRoute,
  getSettings: settingsRoute, updateRoom: patchRoute, lockRoom: lockRoute, getMe: meRoute,
  switchPlayer: switchRoute, putWishlist: wishlistRoute, revealMonito: monitoRoute,
  getHula: hulaRoute, sendHint: hintRoute, setGuess: guessRoute, putLiham: lihamRoute,
  getKeepsake: keepsakeRoute, listHints: hintsRoute, hideHint: hideRoute, getReveal: revealRoute,
  nextReveal: nextRoute, getLeaderboard: boardRoute,
};

let db: Db;
/** Every raw reply sent since the last clear, to search for secrets. */
let wire: string[] = [];

/** One phone: the real client and the real routes, with its own cookie. */
function phone() {
  let cookie = "";
  const transport: Transport = async (name, params, body) => {
    const { method } = routes[name];
    const req = new Request("http://localhost/api", {
      method,
      headers: { cookie, ...(method === "GET" ? {} : { "content-type": "application/json" }) },
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    });
    const res = await handlers[name]!(req, { params: Promise.resolve(params) });
    cookie = res.headers.get("set-cookie")?.split(";")[0] ?? cookie;
    const text = await res.text();
    wire.push(text);
    const json: unknown = JSON.parse(text);
    if (!res.ok) throw new ApiRequestError(res.status, ErrorReply.parse(json).error);
    return (json as { data: unknown }).data;
  };
  return { api: createApiClient(transport), cookie: () => cookie };
}
type Phone = ReturnType<typeof phone>;

const NAMES = ["Ana", "Ben", "Carla", "Dan", "Ela"];
const at = (iso: string) => vi.setSystemTime(new Date(iso));
const one = async <T extends Record<string, unknown>>(sql: string, params: unknown[] = []) =>
  (await db.query<T>(sql, params)).rows[0]!;

async function newRoom(extra: object = {}) {
  const host = phone();
  const me = await host.api.createRoom({
    name: "Test family",
    budgetPhp: 500,
    exchangeDate: "2027-12-24",
    organizer: { displayName: NAMES[0]!, pin: "1111" },
    players: NAMES.slice(1).map((displayName) => ({ displayName })),
    ...extra,
  });
  const code = me.room.code;
  await host.api.updateRoom(code, { status: "joining" });
  const ids = Object.fromEntries(me.room.players.map((p) => [p.displayName, p.id]));
  return { host, code, ids };
}

async function fullRoom(extra: object = {}) {
  const { host, code, ids } = await newRoom(extra);
  const phones: Record<string, Phone> = { Ana: host };
  for (const name of NAMES.slice(1)) {
    phones[name] = phone();
    await phones[name]!.api.login(code, { playerId: ids[name]!, pin: "2222" });
  }
  return { host, code, ids, phones };
}

beforeAll(async () => {
  db = await openLocalDb();
  setDb(db);
}, 60_000);
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  at("2027-12-01T04:00:00Z");
  await db.query("delete from rate_limits");
  wire = [];
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("joining", () => {
  it("creates a room, signs the organizer in and lets players join with a PIN", async () => {
    const { host, code, ids } = await newRoom({ blockedPairs: [["Ana", "Ben"]] });
    expect((await host.api.getSettings(code)).blockedPairs).toHaveLength(1);
    const ben = phone();
    expect((await ben.api.getRoom(code.toLowerCase())).status).toBe("joining");
    const me = await ben.api.login(code, { playerId: ids.Ben!, pin: "4321" });
    expect(me.player).toMatchObject({ displayName: "Ben", hasJoined: true });
    await ben.api.putWishlist({ wishes: [{ title: "Mug", note: null, url: null }] });
    expect((await ben.api.getMe()).wishlist).toMatchObject([{ title: "Mug", position: 1 }]);
    await ben.api.logout();
    await expect(ben.api.getMe()).rejects.toMatchObject({ code: "unauthorized" });
  });

  it("stores PINs only as argon2 hashes and never sends them", async () => {
    const { ids } = await fullRoom();
    const row = await one<{ pin_hash: string }>("select pin_hash from players where id = $1", [ids.Ben]);
    expect(row.pin_hash).toMatch(/^\$argon2id\$/);
    expect(wire.join()).not.toContain("argon2");
  });

  it("locks one player for 15 minutes after 5 wrong tries, and only that player", async () => {
    const { code, ids } = await fullRoom();
    const thief = phone();
    const attempt = (name: string, pin: string) => thief.api.login(code, { playerId: ids[name]!, pin });
    for (const attemptsLeft of [4, 3, 2, 1, 0]) {
      await expect(attempt("Ben", "0000")).rejects.toMatchObject({ detail: { code: "wrong_pin", attemptsLeft } });
    }
    await expect(attempt("Ben", "2222")).rejects.toMatchObject({ status: 423, code: "pin_locked" });
    await attempt("Carla", "2222");
    at("2027-12-01T04:14:00Z");
    await expect(attempt("Ben", "2222")).rejects.toMatchObject({ code: "pin_locked" });
    at("2027-12-01T04:16:00Z");
    await expect(attempt("Ben", "0000")).rejects.toMatchObject({ detail: { attemptsLeft: 4 } });
    expect((await attempt("Ben", "2222")).player.displayName).toBe("Ben");
  });

  it("counts wrong PINs sent at the same moment", async () => {
    const { code, ids } = await fullRoom();
    const tries = await Promise.allSettled(
      Array.from({ length: 12 }, () => phone().api.login(code, { playerId: ids.Ben!, pin: "0000" })),
    );
    const codes = tries.map((t) => (t as PromiseRejectedResult).reason.code);
    expect(codes.filter((c) => c === "wrong_pin")).toHaveLength(5);
    expect(codes.filter((c) => c === "pin_locked")).toHaveLength(7);
  });

  it("lets the organizer replace a forgotten PIN on a phone that is still in, and nobody else", async () => {
    const { host, code, ids, phones } = await fullRoom();
    const tv = phone();
    await tv.api.login(code, { playerId: ids.Ana!, pin: "1111" });
    const lost = phone();
    for (let i = 0; i < 5; i++) {
      await expect(lost.api.login(code, { playerId: ids.Ana!, pin: "0000" })).rejects.toThrow();
    }
    await expect(lost.api.login(code, { playerId: ids.Ana!, pin: "1111" })).rejects.toThrow(
      "Too many wrong tries. Wait 15 minutes.",
    );
    await host.api.lockRoom(code); // Names are drawn already, and it still works.
    await host.api.updateRoom(code, { myPin: "7777" });

    expect((await host.api.getMe()).player.displayName).toBe("Ana");
    await expect(tv.api.getMe()).rejects.toMatchObject({ code: "unauthorized" });
    await expect(lost.api.login(code, { playerId: ids.Ana!, pin: "1111" })).rejects.toMatchObject({ code: "wrong_pin" });
    expect((await lost.api.login(code, { playerId: ids.Ana!, pin: "7777" })).player.isOrganizer).toBe(true);
    expect((await one<{ pin_hash: string }>("select pin_hash from players where id = $1", [ids.Ana])).pin_hash).toMatch(
      /^\$argon2id\$/,
    );

    await expect(phones.Ben!.api.updateRoom(code, { myPin: "8888" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(phone().api.updateRoom(code, { myPin: "8888" })).rejects.toMatchObject({ code: "unauthorized" });
    expect((await phones.Ben!.api.getMe()).player.displayName).toBe("Ben");

    // Hashing a PIN is slow on purpose, so this counts toward the same limit as logging in.
    await db.query("update rate_limits set count = 150");
    await expect(host.api.updateRoom(code, { myPin: "6666" })).rejects.toMatchObject({ status: 429 });
    expect((await host.api.updateRoom(code, { name: "Still works" })).room.name).toBe("Still works");
  });

  it("replaces the organizer's PIN, not the kid's, while they play as their kid", async () => {
    const { host, code, ids } = await fullRoom();
    const { players } = await host.api.updateRoom(code, { addPlayers: [{ displayName: "Kiko", isKid: true }] });
    const kid = players.find((p) => p.displayName === "Kiko")!.id;
    await host.api.updateRoom(code, { updatePlayers: [{ id: kid, managedBy: ids.Ana! }] });
    await host.api.switchPlayer({ playerId: kid });
    await host.api.updateRoom(code, { myPin: "7777" });
    expect((await host.api.getMe()).player.id).toBe(kid);
    expect((await phone().api.login(code, { playerId: ids.Ana!, pin: "7777" })).player.id).toBe(ids.Ana);
    expect(await one("select pin_hash from players where id = $1", [kid])).toEqual({ pin_hash: null });
  });

  it("signs old phones out when the organizer resets a PIN", async () => {
    const { host, code, ids, phones } = await fullRoom();
    await host.api.updateRoom(code, { resetPinPlayerIds: [ids.Ben!] });
    await expect(phones.Ben!.api.getMe()).rejects.toMatchObject({ code: "unauthorized" });
    await phones.Ben!.api.login(code, { playerId: ids.Ben!, pin: "9999" });
    await expect(host.api.updateRoom(code, { resetPinPlayerIds: [ids.Ana!] })).rejects.toMatchObject({
      code: "bad_request",
    });
  });

  it("lets a grown-up play for a kid, and nobody else's", async () => {
    const { host, code, ids, phones } = await fullRoom();
    const added = await host.api.updateRoom(code, { addPlayers: [{ displayName: "Junior", isKid: true }] });
    const kid = added.players.find((p) => p.displayName === "Junior")!.id;
    await host.api.updateRoom(code, { updatePlayers: [{ id: kid, managedBy: ids.Ben! }] });
    await expect(phone().api.login(code, { playerId: kid, pin: "1234" })).rejects.toMatchObject({ code: "forbidden" });
    await expect(phones.Carla!.api.switchPlayer({ playerId: kid })).rejects.toMatchObject({ code: "forbidden" });
    await expect(phones.Ben!.api.switchPlayer({ playerId: ids.Carla! })).rejects.toMatchObject({ code: "forbidden" });
    const asKid = await phones.Ben!.api.switchPlayer({ playerId: kid });
    expect(asKid.player.displayName).toBe("Junior");
    expect(asKid.canPlayAs.map((p) => p.displayName)).toEqual(["Ben"]);
    expect((await phones.Ben!.api.switchPlayer({ playerId: ids.Ben! })).player.displayName).toBe("Ben");
  });

  it("keeps organizer routes, other rooms and other sites out", async () => {
    const { code, phones } = await fullRoom();
    const other = await newRoom();
    for (const call of [
      () => phones.Ben!.api.getSettings(code),
      () => phones.Ben!.api.updateRoom(code, { name: "Mine" }),
      () => phones.Ben!.api.lockRoom(code),
      () => phones.Ben!.api.listHints(code),
      () => phones.Ben!.api.nextReveal(code, { from: null }),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: "forbidden" });
    }
    await expect(other.host.api.getSettings(code)).rejects.toMatchObject({ code: "unauthorized" });
    await expect(other.host.api.getReveal(code)).rejects.toMatchObject({ code: "unauthorized" });
    const forged = await wishlistRoute(
      new Request("http://localhost/api", {
        method: "PUT",
        headers: {
          cookie: phones.Ben!.cookie(),
          host: "localhost",
          origin: "https://evil.example",
          "content-type": "application/json",
        },
        body: JSON.stringify({ wishes: [] }),
      }),
    );
    expect(forged.status).toBe(403);
    const tampered = new Request("http://localhost/api", { headers: { cookie: `${phones.Ben!.cookie()}x` } });
    expect((await meRoute(tampered)).status).toBe(401);
  });

  it("limits how fast one address can make rooms", async () => {
    for (let i = 0; i < 10; i++) await phone().api.createRoom({
      name: "x", budgetPhp: 1, exchangeDate: "2027-12-24",
      organizer: { displayName: "Ana", pin: "1111" }, players: [],
    });
    await expect(newRoom()).rejects.toMatchObject({ status: 429 });
  });

  it("refuses past dates, taken names and removing the organizer", async () => {
    await expect(newRoom({ exchangeDate: "2027-11-30" })).rejects.toMatchObject({ code: "bad_request" });
    const { host, code, ids } = await newRoom();
    for (const change of [
      { addPlayers: [{ displayName: "BEN", isKid: false }] },
      { updatePlayers: [{ id: ids.Ben!, displayName: "Carla" }] },
      { removePlayerIds: [ids.Ana!] },
    ]) {
      await expect(host.api.updateRoom(code, change)).rejects.toMatchObject({ code: "bad_request" });
    }
    const after = await host.api.updateRoom(code, { removePlayerIds: [ids.Ela!] });
    expect(after.players).toHaveLength(4);
  });
});

describe("the draw", () => {
  it("gives everyone one person and tells each player only their own", async () => {
    const { host, code, ids, phones } = await fullRoom();
    await phones.Ben!.api.putWishlist({ wishes: [{ title: "Mug", note: null, url: null }] });
    wire = [];
    expect((await host.api.lockRoom(code)).status).toBe("drawn");
    await expect(host.api.lockRoom(code)).rejects.toMatchObject({ code: "wrong_status" });
    // Nothing but a player's own reveal may mention an assignment, not even to the organizer.
    await host.api.getSettings(code);
    await host.api.getMe();
    expect(wire.join()).not.toMatch(/monito|giver|receiver|assignment/i);

    const got = new Set<string>();
    for (const name of NAMES) {
      const { monito, wishlist } = await phones[name]!.api.revealMonito();
      const truth = await one<{ receiver_id: string }>(
        "select receiver_id from assignments where giver_id = $1", [ids[name]],
      );
      expect(monito.id).toBe(truth.receiver_id);
      if (monito.displayName === "Ben") expect(wishlist).toMatchObject([{ title: "Mug" }]);
      got.add(monito.id);
      expect((await phones[name]!.api.getMe()).hasSeenDraw).toBe(true);
    }
    expect(got.size).toBe(5);
    await expect(host.api.updateRoom(code, { budgetPhp: 1 })).rejects.toMatchObject({ code: "wrong_status" });
  });

  it("lets one phone go around the room: a first PIN after the draw, one slip each, signed out in between", async () => {
    const { host, code, ids } = await newRoom();
    const { players } = await host.api.updateRoom(code, { addPlayers: [{ displayName: "Junior", isKid: true }] });
    ids.Junior = players.find((p) => p.displayName === "Junior")!.id;
    await host.api.updateRoom(code, { updatePlayers: [{ id: ids.Junior, managedBy: ids.Ben! }] });
    await host.api.lockRoom(code);
    const { api } = host; // The organizer's own phone, handed over.
    const drew = new Map<string, string>();
    const draw = async (name: string) => {
      wire = [];
      const { monito } = await api.revealMonito();
      drew.set(ids[name]!, monito.id);
      // The reply never says whose slip it is, or what anyone before them drew.
      const others = NAMES.concat("Junior").filter((n) => n !== monito.displayName);
      for (const other of others) expect(wire.join()).not.toContain(other);
    };
    for (const name of NAMES) {
      await api.logout();
      await expect(api.getMe()).rejects.toMatchObject({ code: "unauthorized" });
      await expect(api.revealMonito()).rejects.toMatchObject({ code: "unauthorized" });
      const me = await api.login(code, { playerId: ids[name]!, pin: "1111" });
      expect(me).toMatchObject({ hasSeenDraw: false, player: { displayName: name } });
      await draw(name);
      if (name !== "Ben") continue;
      expect(me.canPlayAs.map((p) => p.displayName)).toEqual(["Junior"]);
      expect((await api.switchPlayer({ playerId: ids.Junior })).hasSeenDraw).toBe(false);
      await draw("Junior");
    }
    expect(new Set(drew.values()).size).toBe(6);
    for (const [giver, receiver] of drew) expect(receiver).not.toBe(giver);
    // Someone else's name still takes that person's PIN.
    await api.logout();
    await expect(api.login(code, { playerId: ids.Carla!, pin: "2222" })).rejects.toMatchObject({ code: "wrong_pin" });
  });

  it("says who is blocked too much", async () => {
    const { host, code, ids } = await newRoom();
    await host.api.updateRoom(code, {
      blockedPairs: ["Ana", "Carla", "Dan"].map((n) => ({ playerA: ids.Ben!, playerB: ids[n]! })),
    });
    await expect(host.api.lockRoom(code)).rejects.toMatchObject({
      status: 422,
      detail: { code: "draw_impossible", playerIds: [ids.Ben] },
    });
    expect((await host.api.getRoom(code)).status).toBe("joining");
  });

  it("never pairs people from the same household", async () => {
    for (let i = 0; i < 6; i++) {
      await db.query("delete from rate_limits");
      const { host, code, ids } = await newRoom({
        organizer: { displayName: "Ana", pin: "1111", household: 1 },
        players: [
          { displayName: "Ben", household: 1 },
          { displayName: "Carla", household: 2 },
          { displayName: "Dan", household: 2 },
          { displayName: "Ela" },
        ],
      });
      await host.api.updateRoom(code, { updatePlayers: [{ id: ids.Ela!, household: 3 }] });
      await host.api.lockRoom(code);
      const { rows } = await db.query(
        `select 1 from assignments a join players g on g.id = a.giver_id join players r on r.id = a.receiver_id
         join rooms on rooms.id = a.room_id where rooms.code = $1 and g.household = r.household`, [code],
      );
      expect(rows).toEqual([]);
    }
  });

  it("names the household that is too big to keep apart, and shows households to no one else", async () => {
    const { host, code, ids } = await newRoom();
    await host.api.updateRoom(code, {
      updatePlayers: ["Ana", "Ben", "Carla"].map((n) => ({ id: ids[n]!, household: 1 })),
    });
    await expect(host.api.lockRoom(code)).rejects.toMatchObject({
      code: "draw_impossible",
      message: expect.stringContaining("Household 1 is 3 of 5 people"),
    });
    expect(JSON.stringify(await host.api.getRoom(code))).not.toContain("household");
  });

  it("never repeats last year's pairs when the rooms are linked", async () => {
    const pairs = async (r: Awaited<ReturnType<typeof newRoom>>) => {
      await r.host.api.lockRoom(r.code);
      const { rows } = await db.query<{ g: string; r: string }>(
        `select g.display_name as g, r.display_name as r from assignments a
         join players g on g.id = a.giver_id join players r on r.id = a.receiver_id
         join rooms on rooms.id = a.room_id where rooms.code = $1`, [r.code],
      );
      return rows.map((x) => `${x.g} ${x.r}`);
    };
    for (let i = 0; i < 5; i++) {
      await db.query("delete from rate_limits");
      at("2027-12-01T04:00:00Z");
      const first = await newRoom();
      const { familyKey } = await first.host.api.getSettings(first.code);
      const before = await pairs(first);
      await db.query("delete from rooms where code = $1", [first.code]);
      at("2028-12-01T04:00:00Z");
      const now = await pairs(await newRoom({ exchangeDate: "2028-12-24", familyKey }));
      expect(now.filter((p) => before.includes(p))).toEqual([]);
    }
    const kept = JSON.stringify((await db.query("select * from past_pairs")).rows);
    expect(kept).not.toMatch(/Ana|Ben|Carla/);
  });
});

describe("Hula Week and Reveal Night", () => {
  it("plays a whole week and night without leaking anything early", async () => {
    const { host, code, ids, phones } = await fullRoom();
    await host.api.lockRoom(code);
    const nameOf = Object.fromEntries(Object.entries(ids).map(([n, id]) => [id, n]));
    const { rows } = await db.query<{ giver_id: string; receiver_id: string }>(
      "select giver_id, receiver_id from assignments a join rooms r on r.id = a.room_id where r.code = $1", [code],
    );
    const santaOf = Object.fromEntries(rows.map((r) => [nameOf[r.receiver_id]!, nameOf[r.giver_id]!]));

    await expect(phones.Ben!.api.getHula()).rejects.toMatchObject({ code: "wrong_status" });
    for (const name of NAMES) await phones[name]!.api.putLiham({ text: `LETTER-FROM-${name}` });

    for (const day of [1, 2, 3, 4, 5]) {
      // Just after midnight in Manila, still the day before in UTC.
      at(`2027-12-${17 + day}T16:30:00Z`);
      wire = [];
      for (const name of NAMES) {
        const { api } = phones[name]!;
        const view = await api.getHula();
        expect(view).toMatchObject({ day, totalDays: 5, myHintToday: null, myGuessToday: null });
        await api.sendHint({ text: `hint ${day} for ${name}'s person` });
        await expect(api.sendHint({ text: "again" })).rejects.toMatchObject({ code: "already_done" });
        const guess = day >= 4 ? santaOf[name]! : NAMES.find((n) => n !== name && n !== santaOf[name])!;
        await api.setGuess({ playerId: ids[guess]! });
        await expect(api.setGuess({ playerId: ids[guess]! })).rejects.toMatchObject({ code: "already_done" });
      }
      const view = await phones.Ben!.api.getHula();
      expect(view.hintsReceived).toHaveLength(day);
      expect(view.hintsReceived.at(-1)).toMatchObject({ text: `hint ${day} for ${santaOf.Ben}'s person` });
      await host.api.listHints(code);
      expect(wire.join()).not.toMatch(/giver|receiver|LETTER/i);
    }
    await expect(phones.Ben!.api.setGuess({ playerId: ids.Ben! })).rejects.toMatchObject({ code: "bad_request" });

    // Hiding a hint removes its text for the receiver.
    const { hints } = await host.api.listHints(code);
    const bens = hints.find((h) => h.day === 5 && h.text.includes(`for ${santaOf.Ben}'s`))!;
    await host.api.hideHint(code, bens.id, { hidden: true });
    expect((await phones.Ben!.api.getHula()).hintsReceived.at(-1)).toEqual({ day: 5, hidden: true });

    await expect(phones.Ben!.api.getLeaderboard(code)).rejects.toMatchObject({ code: "wrong_status" });
    expect(await phones.Ben!.api.getReveal(code)).toEqual({ phase: "not_started", total: 5 });

    at("2027-12-24T12:00:00Z");
    let state: RevealState = await host.api.nextReveal(code, { from: null });
    const seen: string[] = [];
    while (state.phase === "in_progress") {
      const { card } = state;
      const name = card.player.displayName;
      const santa = santaOf[name]!;
      wire = [];
      expect(await phones.Dan!.api.getReveal(code)).toEqual(state);
      if (card.step === "guess") {
        expect(card).not.toHaveProperty("santa");
        expect(card.finalGuess?.displayName).toBe(santa);
      }
      if (card.step !== "liham") expect(wire.join()).not.toContain("LETTER");
      else {
        expect(card.liham).toBe(`LETTER-FROM-${santa}`);
        expect(wire.join().match(/LETTER/g)).toHaveLength(1);
        seen.push(name);
      }
      expect((await phones.Dan!.api.getLeaderboard(code)).awards).toBeNull();
      const from = { index: card.index, step: card.step };
      state = await host.api.nextReveal(code, { from });
      await expect(host.api.nextReveal(code, { from })).rejects.toMatchObject({
        code: state.phase === "finished" ? "wrong_status" : "stale",
      });
    }
    expect([...seen].sort()).toEqual(NAMES);
    expect(state).toEqual({ phase: "finished", total: 5 });

    const board = await phones.Ben!.api.getLeaderboard(code);
    // Right on days 4 and 5: 12. Three wrong guesses fooled: 9. A hint every day: 5.
    expect(board.entries.map((e) => e.total)).toEqual([26, 26, 26, 26, 26]);
    expect(board.awards?.consistentSanta).toHaveLength(5);
    expect(await phones.Ben!.api.getKeepsake()).toMatchObject({
      santa: { displayName: santaOf.Ben },
      guessedRight: true,
      liham: `LETTER-FROM-${santaOf.Ben}`,
    });
  });

  it("refuses letters and the keepsake at the wrong time", async () => {
    const { host, code, phones } = await fullRoom();
    await expect(phones.Ben!.api.putLiham({ text: "x" })).rejects.toMatchObject({ code: "wrong_status" });
    await host.api.lockRoom(code);
    at("2027-12-23T04:00:00Z");
    await expect(phones.Ben!.api.getKeepsake()).rejects.toMatchObject({ code: "wrong_status" });
    await host.api.nextReveal(code, { from: null });
    await expect(phones.Ben!.api.putLiham({ text: "x" })).rejects.toMatchObject({ code: "wrong_status" });
    await expect(phones.Ben!.api.getKeepsake()).rejects.toMatchObject({ code: "wrong_status" });
  });

  it("can skip the budget, wishlists, hints and guesses", async () => {
    const { host, code, phones } = await fullRoom({ budgetPhp: undefined, wishlists: false, hulaDays: 0 });
    expect(await host.api.getRoom(code)).toMatchObject({ budgetPhp: null, wishlists: false, hulaDays: 0 });
    await expect(
      phones.Ben!.api.putWishlist({ wishes: [{ title: "Mug", note: null, url: null }] }),
    ).rejects.toMatchObject({ code: "forbidden" });
    await host.api.lockRoom(code);
    // Even on the exchange day no week opens, and the night starts from the draw.
    at("2027-12-24T12:00:00Z");
    await expect(host.api.getHula()).rejects.toMatchObject({ code: "wrong_status" });
    await phones.Ben!.api.putLiham({ text: "hi" });
    let state: RevealState = await host.api.nextReveal(code, { from: null });
    while (state.phase === "in_progress") {
      expect(state.card.finalGuess).toBeNull();
      state = await host.api.nextReveal(code, { from: { index: state.card.index, step: state.card.step } });
    }
    expect((await host.api.getLeaderboard(code)).entries.every((e) => e.total === 0)).toBe(true);
  });

  it("can turn a budget on and off before the draw", async () => {
    const { host, code } = await newRoom();
    expect((await host.api.updateRoom(code, { budgetPhp: null })).room.budgetPhp).toBeNull();
    expect((await host.api.updateRoom(code, { name: "New" })).room.budgetPhp).toBeNull();
    expect((await host.api.updateRoom(code, { budgetPhp: 300 })).room.budgetPhp).toBe(300);
  });

  it("starts a shorter week today when names are drawn late", async () => {
    at("2027-12-22T04:00:00Z");
    const { host, code } = await fullRoom();
    expect(await host.api.lockRoom(code)).toMatchObject({ status: "hula", hulaDays: 2 });
    expect(await host.api.getHula()).toMatchObject({ day: 1, totalDays: 2 });
  });
});

describe("the daily job", () => {
  const call = (auth?: string) =>
    cron(new Request("http://localhost/api", { headers: auth ? { authorization: auth } : {} }));

  it("needs the secret", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer undefined")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "right");
    expect((await call("Bearer wrong")).status).toBe(401);
  });

  it.each([
    ["starts before midnight and ends after it", "2027-12-24T15:50:00Z"],
    ["starts after midnight", "2027-12-24T16:02:00Z"],
  ])("leaves a Reveal Night alone that %s", async (_, start) => {
    vi.stubEnv("CRON_SECRET", "right");
    at("2027-12-24T11:00:00Z"); // 7 p.m. on the day of the exchange, and only now they draw.
    const { host, code } = await fullRoom();
    expect(await host.api.lockRoom(code)).toMatchObject({ status: "hula", hulaDays: 1 });
    at(start);
    let state = await host.api.nextReveal(code, { from: null });
    at("2027-12-24T16:05:00Z"); // 12:05 a.m. on the 25th, when the job runs.
    expect((await call("Bearer right")).status).toBe(200);
    expect(await host.api.getReveal(code)).toEqual(state);
    while (state.phase === "in_progress") {
      state = await host.api.nextReveal(code, { from: { index: state.card.index, step: state.card.step } });
    }
    expect(state.phase).toBe("finished");
    expect((await host.api.getLeaderboard(code)).entries.length).toBeGreaterThan(2);
  });

  it("opens days and deletes rooms 60 days after the exchange", async () => {
    vi.stubEnv("CRON_SECRET", "right");
    await db.query("delete from rooms");
    const { host, code } = await fullRoom();
    await host.api.lockRoom(code);
    at("2027-12-18T16:05:00Z");
    expect(await (await call("Bearer right")).json()).toMatchObject({ data: { roomsAdvanced: 1, roomsFailed: 0 } });
    expect(await one("select status, hula_day, delete_after::date::text as gone from rooms")).toEqual({
      status: "hula",
      hula_day: 1,
      gone: "2028-02-22",
    });
    await db.query("update rooms set delete_after = now() - interval '1 minute'");
    await call("Bearer right");
    expect((await db.query("select 1 from players")).rows).toEqual([]);
  });
});
