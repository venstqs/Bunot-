import { ApiRequestError, createApiClient, type ApiClient, type Transport } from "../api-client";
import {
  LIMITS,
  type ErrorCode,
  type LeaderboardEntry,
  type PlayerRef,
  type RequestOf,
  type RevealStep,
  type RoomStatus,
  type RouteName,
} from "../contract";
import {
  MOCK_FAMILY_KEY,
  MOCK_PIN,
  MOCK_TODAY,
  mockAssignments,
  mockBlockedPairs,
  mockGuesses,
  mockHints,
  mockJoinedCount,
  mockLihams,
  mockPlayers,
  mockPrompts,
  mockRoom,
  newMockId,
  type MockGuess,
  type MockHint,
  type MockPlayer,
} from "./data";

export { MOCK_PIN, mockPlayerId, mockRoom } from "./data";

export type MockOptions = {
  status?: RoomStatus;
  /** Player id to be logged in as (see mockPlayerId), or null for a visitor. Default: Mark. */
  as?: string | null;
  /** Hula day, 1 to 5. Default 3. */
  day?: number;
  /** Where Reveal Night stands when status is "reveal". Default: first player, "guess". */
  revealAt?: { index: number; step: RevealStep };
  /** Pretend network delay in ms. Default 0. */
  delayMs?: number;
};

type Player = MockPlayer & { joined: boolean; pin: string; wrongPins: number };

const httpStatus: Record<ErrorCode, number> = {
  bad_request: 400,
  unauthorized: 401,
  wrong_pin: 401,
  forbidden: 403,
  not_found: 404,
  wrong_status: 409,
  already_done: 409,
  stale: 409,
  draw_impossible: 422,
  pin_locked: 423,
  rate_limited: 429,
  internal: 500,
};
const fail = (code: ErrorCode, message: string, extra: object = {}): never => {
  throw new ApiRequestError(httpStatus[code], { code, message, ...extra });
};

const steps: RevealStep[] = ["guess", "santa", "liham"];
const lockEnd = () => new Date(Date.now() + LIMITS.pinLockMinutes * 60_000).toISOString();

/**
 * An in-memory room behind the same interface as the real API. It remembers what you do
 * (send a hint, advance the reveal) until the client is thrown away.
 */
export function createMockClient(options: MockOptions = {}): ApiClient {
  const initial = options.status ?? "hula";
  const isDrawn = !["setup", "joining"].includes(initial);
  const hulaStarted = ["hula", "reveal", "done"].includes(initial);
  const s = {
    room: { ...mockRoom, budgetPhp: mockRoom.budgetPhp as number | null, status: initial },
    me: options.as === undefined ? mockPlayers[5]!.id : options.as,
    /** Who typed the PIN; differs from `me` while a grown-up plays as a kid. */
    actor: options.as === undefined ? mockPlayers[5]!.id : options.as,
    day: options.day ?? MOCK_TODAY,
    players: mockPlayers.map((p, i): Player => {
      const joined = i < mockJoinedCount[initial];
      const wishes = joined && initial !== "setup" ? p.wishes : [];
      return { ...p, joined, wishes, pin: MOCK_PIN, wrongPins: 0 };
    }),
    blockedPairs: [...mockBlockedPairs],
    assignments: new Map(isDrawn ? mockAssignments : []),
    seen: new Set(hulaStarted ? mockAssignments.keys() : []),
    hints: [] as MockHint[],
    guesses: [] as MockGuess[],
    lihams: new Map(["reveal", "done"].includes(initial) ? mockLihams : []),
    reveal: options.revealAt ?? { index: 0, step: "guess" as RevealStep },
  };
  if (hulaStarted) {
    const lastDay = initial === "hula" ? s.day : s.room.hulaDays;
    // Today is still open for the logged-in player, so the composer and chips are usable.
    const isOpen = (who: string, day: number) =>
      initial === "hula" && who === s.me && day === s.day;
    s.hints = mockHints
      .filter((h) => h.day <= lastDay && !isOpen(h.giverId, h.day))
      .map((h) => ({ ...h }));
    s.guesses = mockGuesses.filter((g) => g.day <= lastDay && !isOpen(g.guesserId, g.day));
  }

  const find = (id: string) =>
    s.players.find((p) => p.id === id) ?? fail("not_found", "That player is not in this room.");
  const ref = (id: string): PlayerRef => ({ id, displayName: find(id).displayName });
  const summary = (p: Player) => ({
    ...ref(p.id),
    isOrganizer: p.isOrganizer,
    isKid: p.isKid,
    hasJoined: p.joined || p.managedBy !== null,
  });
  const room = () => ({ ...s.room, players: s.players.map(summary) });
  const wishlist = (id: string) => find(id).wishes.map((w, i) => ({ ...w, position: i + 1 }));
  const viewer = () => find(s.me ?? fail("unauthorized", "Please log in first."));
  const organizer = () => {
    if (!viewer().isOrganizer) fail("forbidden", "Only the organizer can do that.");
  };
  const during = (...allowed: RoomStatus[]) => {
    if (!allowed.includes(s.room.status)) {
      fail("wrong_status", `Not available while the room is ${s.room.status}.`);
    }
  };
  const me = () => {
    const p = viewer();
    return {
      player: summary(p),
      room: room(),
      wishlist: wishlist(p.id),
      hasSeenDraw: s.seen.has(p.id),
      liham: s.lihams.get(p.id) ?? null,
      canPlayAs: s.players
        .filter((o) => o.id !== p.id && (o.id === s.actor || o.managedBy === s.actor))
        .map((o) => ref(o.id)),
    };
  };
  const settings = () => ({
    room: room(),
    blockedPairs: s.blockedPairs,
    familyKey: MOCK_FAMILY_KEY,
    players: s.players.map((p) => ({
      ...summary(p),
      managedBy: p.managedBy,
      household: p.household,
      pinLockedUntil: p.wrongPins >= LIMITS.pinAttempts ? lockEnd() : null,
      hasWishlist: p.wishes.length > 0,
    })),
  });
  const newPlayer = (
    displayName: string,
    isKid: boolean,
    isOrganizer = false,
    household: number | null = null,
  ): Player => ({
    id: newMockId(),
    displayName,
    isOrganizer,
    isKid,
    managedBy: null,
    household,
    wishes: [],
    joined: isOrganizer,
    pin: MOCK_PIN,
    wrongPins: 0,
  });

  // Reveal Night walks from each player to their Santa, so the next card is that Santa's own.
  const santaOf = (id: string) => [...s.assignments].find(([, receiver]) => receiver === id)![0];
  const revealOrder = () => {
    const order = [s.players[0]!.id];
    while (order.length < s.players.length) order.push(santaOf(order.at(-1)!));
    return order;
  };
  const guessOn = (id: string, day: number) =>
    s.guesses.find((g) => g.guesserId === id && g.day === day)?.santaId;
  /** The last guess a player made, even if they skipped the last day. */
  const finalGuess = (id: string) =>
    s.guesses.filter((g) => g.guesserId === id).sort((a, b) => b.day - a.day)[0]?.santaId;

  const revealState = () => {
    const total = s.players.length;
    if (s.room.status === "done") return { phase: "finished", total };
    if (s.room.status !== "reveal") return { phase: "not_started", total };
    const { index, step } = s.reveal;
    const playerId = revealOrder()[index]!;
    const guess = finalGuess(playerId);
    const base = { index, player: ref(playerId), finalGuess: guess ? ref(guess) : null };
    if (step === "guess") return { phase: "in_progress", total, card: { step, ...base } };
    const santa = santaOf(playerId);
    const known = { ...base, santa: ref(santa), guessedRight: guess === santa };
    const card =
      step === "santa"
        ? { step, ...known }
        : { step, ...known, liham: s.lihams.get(santa) ?? null };
    return { phase: "in_progress", total, card };
  };

  const leaderboard = () => {
    during("reveal", "done");
    const isFinal = s.room.status === "done";
    const { index, step } = s.reveal;
    const shownCount = isFinal ? s.players.length : step === "guess" ? index : index + 1;
    const score = new Map<string, LeaderboardEntry>(
      s.players.map((p) => [
        p.id,
        { player: ref(p.id), total: 0, detective: 0, ninja: 0, consistent: 0 },
      ]),
    );
    const days = Array.from({ length: s.room.hulaDays }, (_, d) => d + 1);
    for (const id of revealOrder().slice(0, shownCount)) {
      const santa = santaOf(id);
      const guesses = days.map((d) => guessOn(id, d)).filter((g) => g !== undefined);
      const rightDays = guesses.filter((g) => g === santa).length;
      if (finalGuess(id) === santa) score.get(id)!.detective = 10 + 2 * (rightDays - 1);
      score.get(santa)!.ninja = 3 * (guesses.length - rightDays);
      if (days.length > 0 && days.every((d) => s.hints.some((h) => h.giverId === santa && h.day === d))) {
        score.get(santa)!.consistent = 5;
      }
    }
    const entries = [...score.values()]
      .map((e) => ({ ...e, total: e.detective + e.ninja + e.consistent }))
      .sort(
        (a, b) => b.total - a.total || a.player.displayName.localeCompare(b.player.displayName),
      );
    const top = (key: "detective" | "ninja" | "consistent") => {
      const best = Math.max(...entries.map((e) => e[key]));
      return best > 0 ? entries.filter((e) => e[key] === best).map((e) => e.player) : [];
    };
    const awards = {
      bestDetective: top("detective"),
      ninjaSanta: top("ninja"),
      consistentSanta: top("consistent"),
    };
    return { isFinal, entries, awards: isFinal ? awards : null };
  };

  const handlers: {
    [N in RouteName]?: (body: RequestOf<N>, params: { hintId?: string }) => unknown;
  } = {
    createRoom: (b) => {
      s.players = [
        { ...newPlayer(b.organizer.displayName, false, true, b.organizer.household), pin: b.organizer.pin },
        ...b.players.map((p) => newPlayer(p.displayName, p.isKid ?? false, false, p.household)),
      ];
      const idOf = (name: string) =>
        s.players.find((p) => p.displayName.toLowerCase() === name.toLowerCase())!.id;
      s.blockedPairs = (b.blockedPairs ?? []).map(([x, y]) => ({
        playerA: idOf(x),
        playerB: idOf(y),
      }));
      s.room = {
        code: mockRoom.code,
        name: b.name,
        budgetPhp: b.budgetPhp ?? null,
        wishlists: b.wishlists ?? true,
        exchangeDate: b.exchangeDate,
        hulaDays: b.hulaDays ?? 5,
        timezone: b.timezone ?? "Asia/Manila",
        status: "setup",
      };
      s.assignments.clear();
      s.seen.clear();
      s.lihams.clear();
      s.hints = [];
      s.guesses = [];
      s.me = s.actor = s.players[0]!.id;
      return me();
    },
    getRoom: room,
    login: (b) => {
      const p = find(b.playerId);
      if (p.wrongPins >= LIMITS.pinAttempts) {
        fail("pin_locked", "Too many tries. Wait 15 minutes or ask the organizer to reset it.", {
          lockedUntil: lockEnd(),
        });
      }
      if (!p.joined) {
        p.joined = true;
        p.pin = b.pin;
      } else if (p.pin !== b.pin) {
        p.wrongPins += 1;
        fail("wrong_pin", "That PIN is not right.", {
          attemptsLeft: LIMITS.pinAttempts - p.wrongPins,
        });
      }
      p.wrongPins = 0;
      s.me = s.actor = p.id;
      return me();
    },
    logout: () => {
      s.me = s.actor = null;
      return {};
    },
    getSettings: () => {
      organizer();
      return settings();
    },
    updateRoom: (b) => {
      organizer();
      const { addPlayers, updatePlayers, removePlayerIds, blockedPairs, resetPinPlayerIds, myPin, ...rest } =
        b;
      const allowedAnytime = ["name", "resetPinPlayerIds", "myPin"];
      if (!Object.keys(b).every((k) => allowedAnytime.includes(k))) during("setup", "joining");
      Object.assign(s.room, rest);
      for (const p of addPlayers ?? []) s.players.push(newPlayer(p.displayName, p.isKid));
      for (const { id, ...changes } of updatePlayers ?? []) Object.assign(find(id), changes);
      for (const id of removePlayerIds ?? []) {
        if (find(id).isOrganizer) fail("bad_request", "The organizer cannot be removed.");
        s.players = s.players.filter((p) => p.id !== id);
        s.blockedPairs = s.blockedPairs.filter((x) => x.playerA !== id && x.playerB !== id);
      }
      if (blockedPairs) s.blockedPairs = blockedPairs;
      for (const id of resetPinPlayerIds ?? []) {
        Object.assign(find(id), { joined: false, wrongPins: 0 });
      }
      if (myPin) Object.assign(find(s.actor!), { pin: myPin, wrongPins: 0 });
      return settings();
    },
    lockRoom: () => {
      organizer();
      during("joining");
      if (s.players.length < LIMITS.minPlayers) {
        fail("draw_impossible", "You need at least 3 players.");
      }
      // Not a real draw: the family room uses its fixed chain, any other room goes in list order.
      const isFamilyRoom =
        s.players.length === mockPlayers.length &&
        s.players.every((p) => mockAssignments.has(p.id));
      s.assignments = isFamilyRoom
        ? new Map(mockAssignments)
        : new Map(s.players.map((p, i) => [p.id, s.players[(i + 1) % s.players.length]!.id]));
      s.room.status = "drawn";
      return room();
    },
    getMe: me,
    switchPlayer: (b) => {
      viewer();
      const target = find(b.playerId);
      if (target.id !== s.actor && target.managedBy !== s.actor) {
        fail("forbidden", "You can only play for kids you manage.");
      }
      s.me = target.id;
      return me();
    },
    getKeepsake: () => {
      const { id } = viewer();
      during("done");
      const santa = santaOf(id);
      const guess = finalGuess(id);
      return {
        santa: ref(santa),
        finalGuess: guess ? ref(guess) : null,
        guessedRight: guess === santa,
        liham: s.lihams.get(santa) ?? null,
      };
    },
    putWishlist: (b) => {
      const p = viewer();
      during("setup", "joining", "drawn", "hula");
      if (!s.room.wishlists) fail("forbidden", "This room does without wishlists.");
      p.wishes = b.wishes;
      return { wishlist: wishlist(p.id) };
    },
    revealMonito: () => {
      const { id } = viewer();
      during("drawn", "hula", "reveal", "done");
      s.seen.add(id);
      const monito = find(s.assignments.get(id)!);
      return {
        monito: { ...ref(monito.id), isKid: monito.isKid },
        wishlist: wishlist(monito.id),
      };
    },
    getHula: () => {
      const { id } = viewer();
      during("hula");
      const guess = guessOn(id, s.day);
      return {
        day: s.day,
        totalDays: s.room.hulaDays,
        prompt: mockPrompts[(s.day - 1) % mockPrompts.length],
        hintsReceived: s.hints
          .filter((h) => h.receiverId === id)
          .sort((a, b) => a.day - b.day)
          .map(({ day, hidden, text }) => (hidden ? { day, hidden } : { day, hidden, text })),
        myHintToday: s.hints.find((h) => h.giverId === id && h.day === s.day)?.text ?? null,
        myGuessToday: guess ? ref(guess) : null,
        guessCandidates: s.players.filter((p) => p.id !== id).map((p) => ref(p.id)),
      };
    },
    sendHint: (b) => {
      const { id } = viewer();
      during("hula");
      if (s.hints.some((h) => h.giverId === id && h.day === s.day)) {
        fail("already_done", "You already sent today's hint.");
      }
      s.hints.push({
        id: newMockId(),
        giverId: id,
        receiverId: s.assignments.get(id)!,
        day: s.day,
        text: b.text,
        hidden: false,
      });
      return { day: s.day, text: b.text };
    },
    setGuess: (b) => {
      const { id } = viewer();
      during("hula");
      if (b.playerId === id) fail("bad_request", "You cannot be your own Santa.");
      if (guessOn(id, s.day)) fail("already_done", "You already guessed today.");
      s.guesses.push({ guesserId: id, santaId: find(b.playerId).id, day: s.day });
      return { day: s.day, guess: ref(b.playerId) };
    },
    putLiham: (b) => {
      const { id } = viewer();
      during("drawn", "hula");
      s.lihams.set(id, b.text);
      return { text: b.text };
    },
    listHints: () => {
      organizer();
      // Sorted by text within a day, so the list order says nothing about who wrote what.
      return {
        hints: [...s.hints]
          .sort((a, b) => b.day - a.day || a.text.localeCompare(b.text))
          .map(({ id, day, text, hidden }) => ({ id, day, text, hidden })),
      };
    },
    hideHint: (b, { hintId }) => {
      organizer();
      const hint =
        s.hints.find((h) => h.id === hintId) ?? fail("not_found", "That hint does not exist.");
      hint.hidden = b.hidden;
      return { id: hint.id, day: hint.day, text: hint.text, hidden: hint.hidden };
    },
    getReveal: () => {
      viewer();
      return revealState();
    },
    nextReveal: (b) => {
      organizer();
      if (s.room.hulaDays > 0) during("hula", "reveal");
      else during("drawn", "reveal");
      const at = s.room.status === "reveal" ? s.reveal : null;
      if (b.from?.index !== at?.index || b.from?.step !== at?.step) {
        fail("stale", "The reveal has already moved on.");
      }
      if (!at) {
        s.room.status = "reveal";
        s.reveal = { index: 0, step: "guess" };
      } else if (at.step !== "liham") {
        s.reveal = { index: at.index, step: steps[steps.indexOf(at.step) + 1]! };
      } else if (at.index + 1 < s.players.length) {
        s.reveal = { index: at.index + 1, step: "guess" };
      } else {
        s.room.status = "done";
      }
      return revealState();
    },
    getLeaderboard: () => {
      viewer();
      return leaderboard();
    },
  };

  const transport: Transport = async (name, params, body) => {
    if (options.delayMs) await new Promise((resolve) => setTimeout(resolve, options.delayMs));
    if (params.code !== undefined && params.code.toUpperCase() !== s.room.code) {
      fail("not_found", "No room has that code.");
    }
    const handler = handlers[name] as ((body: unknown, params: object) => unknown) | undefined;
    if (!handler) return fail("not_found", `${name} has no mock.`);
    // Copied, so a screen cannot change the room by editing a reply.
    return structuredClone(handler(body, params));
  };
  return createApiClient(transport);
}
