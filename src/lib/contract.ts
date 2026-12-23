import { z } from "zod";

/**
 * The agreement between backend and screens. Claude Code is the only editor.
 * Any change: bump the version, update mocks and docs/CONTRACT.md in the same commit,
 * and add a HANDOFF entry.
 */
export const CONTRACT_VERSION = "2.1.0";
export const CONTRACT_VERSION_HEADER = "x-bunot-contract";

export const LIMITS = {
  minPlayers: 3,
  maxPlayers: 80,
  maxWishes: 3,
  hintChars: 140,
  lihamChars: 2000,
  pinAttempts: 5,
  pinLockMinutes: 15,
  /** 0 days means the room skips hints and guesses. */
  minHulaDays: 0,
  maxHulaDays: 14,
  maxHouseholds: 40,
} as const;

// ---------- primitives ----------

export const Id = z.uuid();
/** 5 letters, without the look-alikes I, L and O. Lowercase input is accepted. */
export const RoomCode = z.string().trim().toUpperCase().regex(/^[A-HJKMNP-Z]{5}$/);
export const Pin = z.string().regex(/^\d{4}$/);
export const DisplayName = z.string().trim().min(1).max(40);
export const RoomName = z.string().trim().min(1).max(80);
export const BudgetPhp = z.int().min(1).max(1_000_000);
/** People with the same number never draw each other. Null: lives with nobody else here. */
export const Household = z.int().min(1).max(LIMITS.maxHouseholds).nullable();
export const HulaDays = z.int().min(LIMITS.minHulaDays).max(LIMITS.maxHulaDays);
export const HulaDay = z.int().min(1).max(LIMITS.maxHulaDays);
/** Calendar date in the ROOM's timezone, YYYY-MM-DD. */
export const LocalDate = z.iso.date();
export const Timestamp = z.iso.datetime({ offset: true });
export const Timezone = z.string().refine((tz) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}, "Unknown timezone");
export const RoomStatus = z.enum(["setup", "joining", "drawn", "hula", "reveal", "done"]);
export const RevealStep = z.enum(["guess", "santa", "liham"]);

// ---------- shared shapes ----------

export const PlayerRef = z.strictObject({ id: Id, displayName: DisplayName });
export const PlayerSummary = PlayerRef.extend({
  isOrganizer: z.boolean(),
  isKid: z.boolean(),
  hasJoined: z.boolean(),
});
export const RoomSummary = z.strictObject({
  code: RoomCode,
  name: RoomName,
  /** Null when the room has no budget. */
  budgetPhp: BudgetPhp.nullable(),
  /** False when the room does without wishlists. */
  wishlists: z.boolean(),
  exchangeDate: LocalDate,
  hulaDays: HulaDays,
  timezone: Timezone,
  status: RoomStatus,
  players: z.array(PlayerSummary),
});
export const WishInput = z.strictObject({
  title: z.string().trim().min(1).max(80),
  note: z.string().trim().max(200).nullable(),
  url: z.url({ protocol: /^https?$/ }).max(500).nullable(),
});
export const Wish = WishInput.extend({ position: z.int().min(1).max(LIMITS.maxWishes) });
export const Wishlist = z.array(Wish).max(LIMITS.maxWishes);
export const BlockedPair = z
  .strictObject({ playerA: Id, playerB: Id })
  .refine((p) => p.playerA !== p.playerB, "A player cannot be blocked from themselves");
export const Prompt = z.strictObject({ id: Id, textEn: z.string(), textTl: z.string() });

// ---------- rooms ----------

export const CreateRoomRequest = z
  .strictObject({
    name: RoomName,
    budgetPhp: BudgetPhp.nullable().default(null),
    wishlists: z.boolean().default(true),
    exchangeDate: LocalDate,
    hulaDays: HulaDays.default(5),
    timezone: Timezone.default("Asia/Manila"),
    organizer: z.strictObject({
      displayName: DisplayName,
      pin: Pin,
      household: Household.default(null),
    }),
    /** Everyone except the organizer. */
    players: z
      .array(
        z.strictObject({
          displayName: DisplayName,
          isKid: z.boolean().default(false),
          household: Household.default(null),
        }),
      )
      .max(LIMITS.maxPlayers - 1),
    /** Pairs of display names, since ids do not exist yet. */
    blockedPairs: z.array(z.tuple([DisplayName, DisplayName])).max(500).default([]),
    /** From last year's room settings. Keeps last year's pairs apart. */
    familyKey: Id.optional(),
  })
  .superRefine((r, ctx) => {
    const names = [r.organizer, ...r.players].map((p) => p.displayName.toLowerCase());
    if (new Set(names).size !== names.length) {
      ctx.addIssue({ code: "custom", path: ["players"], message: "Names must be unique" });
    }
    r.blockedPairs.forEach(([a, b], i) => {
      const [x, y] = [a.toLowerCase(), b.toLowerCase()];
      if (x === y || !names.includes(x) || !names.includes(y)) {
        ctx.addIssue({
          code: "custom",
          path: ["blockedPairs", i],
          message: "Pair must name two different players",
        });
      }
    });
  });

export const LoginRequest = z.strictObject({ playerId: Id, pin: Pin });

/** Organizer only. Omitted fields stay unchanged; blockedPairs replaces the whole list. */
export const UpdateRoomRequest = z
  .strictObject({
    name: RoomName,
    budgetPhp: BudgetPhp.nullable(),
    wishlists: z.boolean(),
    exchangeDate: LocalDate,
    hulaDays: HulaDays,
    timezone: Timezone,
    status: z.literal("joining"),
    addPlayers: z
      .array(z.strictObject({ displayName: DisplayName, isKid: z.boolean() }))
      .max(LIMITS.maxPlayers),
    updatePlayers: z
      .array(
        z.strictObject({
          id: Id,
          displayName: DisplayName.optional(),
          isKid: z.boolean().optional(),
          managedBy: Id.nullable().optional(),
          household: Household.optional(),
        }),
      )
      .max(LIMITS.maxPlayers),
    removePlayerIds: z.array(Id).max(LIMITS.maxPlayers),
    blockedPairs: z.array(BlockedPair).max(500),
    resetPinPlayerIds: z.array(Id).max(LIMITS.maxPlayers),
    /** A new PIN for the organizer, the one person nobody else can reset. Needs no old PIN. */
    myPin: Pin,
  })
  .partial()
  .refine((r) => Object.keys(r).length > 0, "Nothing to change");

export const RoomSettings = z.strictObject({
  room: RoomSummary,
  blockedPairs: z.array(BlockedPair),
  /** Secret link between this family's rooms across years. Organizer only. */
  familyKey: Id,
  players: z.array(
    PlayerSummary.extend({
      managedBy: Id.nullable(),
      household: Household,
      pinLockedUntil: Timestamp.nullable(),
      hasWishlist: z.boolean(),
    }),
  ),
});

// ---------- me ----------

export const Me = z.strictObject({
  player: PlayerSummary,
  room: RoomSummary,
  wishlist: Wishlist,
  hasSeenDraw: z.boolean(),
  /** My own Liham to my monito, never the one written to me. */
  liham: z.string().nullable(),
  /** Who else this phone may play as: the kids I manage, or me again while playing as a kid. */
  canPlayAs: z.array(PlayerRef),
});
export const SwitchPlayerRequest = z.strictObject({ playerId: Id });
export const PutWishlistRequest = z.strictObject({
  wishes: z.array(WishInput).max(LIMITS.maxWishes),
});
export const WishlistReply = z.strictObject({ wishlist: Wishlist });
export const MyMonito = z.strictObject({
  monito: PlayerRef.extend({ isKid: z.boolean() }),
  wishlist: Wishlist,
});
export const PutLihamRequest = z.strictObject({
  text: z.string().trim().min(1).max(LIMITS.lihamChars),
});
export const LihamReply = z.strictObject({ text: z.string() });

/** Only once the night is over: who my Santa was, and the letter they wrote me. */
export const MyKeepsake = z.strictObject({
  santa: PlayerRef,
  finalGuess: PlayerRef.nullable(),
  guessedRight: z.boolean(),
  liham: z.string().nullable(),
});

// ---------- hula week ----------

/** A hint as its receiver sees it. There is deliberately no giver field. */
export const ReceivedHint = z.discriminatedUnion("hidden", [
  z.strictObject({ day: HulaDay, hidden: z.literal(false), text: z.string() }),
  z.strictObject({ day: HulaDay, hidden: z.literal(true) }),
]);
export const HulaView = z.strictObject({
  day: HulaDay,
  totalDays: HulaDays,
  prompt: Prompt,
  hintsReceived: z.array(ReceivedHint),
  myHintToday: z.string().nullable(),
  myGuessToday: PlayerRef.nullable(),
  guessCandidates: z.array(PlayerRef),
});
export const SendHintRequest = z.strictObject({
  text: z.string().trim().min(1).max(LIMITS.hintChars),
});
export const SendHintReply = z.strictObject({ day: HulaDay, text: z.string() });
export const SetGuessRequest = z.strictObject({ playerId: Id });
export const SetGuessReply = z.strictObject({ day: HulaDay, guess: PlayerRef });

/** Organizer moderation. No giver or receiver: the organizer is a player too. */
export const ModeratedHint = z.strictObject({
  id: Id,
  day: HulaDay,
  text: z.string(),
  hidden: z.boolean(),
});
export const ModeratedHints = z.strictObject({ hints: z.array(ModeratedHint) });
export const HideHintRequest = z.strictObject({ hidden: z.boolean() });

// ---------- reveal night ----------

const cardBase = {
  index: z.int().min(0),
  player: PlayerRef,
  finalGuess: PlayerRef.nullable(),
};
/** Later-step fields do not exist on earlier cards, so they cannot leak. */
export const RevealCard = z.discriminatedUnion("step", [
  z.strictObject({ step: z.literal("guess"), ...cardBase }),
  z.strictObject({
    step: z.literal("santa"),
    ...cardBase,
    santa: PlayerRef,
    guessedRight: z.boolean(),
  }),
  z.strictObject({
    step: z.literal("liham"),
    ...cardBase,
    santa: PlayerRef,
    guessedRight: z.boolean(),
    liham: z.string().nullable(),
  }),
]);
/** The reveal order is never sent: it IS the gift chain. */
export const RevealState = z.discriminatedUnion("phase", [
  z.strictObject({ phase: z.literal("not_started"), total: z.int() }),
  z.strictObject({ phase: z.literal("in_progress"), total: z.int(), card: RevealCard }),
  z.strictObject({ phase: z.literal("finished"), total: z.int() }),
]);
/**
 * The position the remote is showing; null starts the night.
 * A stale position gets a 409, so double taps are safe.
 */
export const RevealNextRequest = z.strictObject({
  from: z.strictObject({ index: z.int().min(0), step: RevealStep }).nullable(),
});
export const LeaderboardEntry = z.strictObject({
  player: PlayerRef,
  total: z.int(),
  detective: z.int(),
  ninja: z.int(),
  consistent: z.int(),
});
/** Counts only cards already shown. Awards stay null until the last one; ties share an award. */
export const Leaderboard = z.strictObject({
  isFinal: z.boolean(),
  entries: z.array(LeaderboardEntry),
  awards: z
    .strictObject({
      bestDetective: z.array(PlayerRef),
      ninjaSanta: z.array(PlayerRef),
      consistentSanta: z.array(PlayerRef),
    })
    .nullable(),
});

// ---------- system ----------

export const Empty = z.strictObject({});
export const CronHulaReply = z.strictObject({ roomsAdvanced: z.int(), roomsFailed: z.int() });
export const HealthReply = z.strictObject({ contractVersion: z.string() });

/** Realtime payload on room:{code}. Refetch through the API when one arrives. */
export const RealtimePing = z.strictObject({ type: z.enum(["room-updated", "reveal-step"]) });
export const roomChannel = (code: string) => `room:${code}`;

export const ErrorCode = z.enum([
  "bad_request",
  "unauthorized",
  "forbidden",
  "not_found",
  "wrong_pin",
  "pin_locked",
  "wrong_status",
  "already_done",
  "stale",
  "draw_impossible",
  "rate_limited",
  "internal",
]);
export const ApiError = z.strictObject({
  code: ErrorCode,
  message: z.string(),
  attemptsLeft: z.int().optional(),
  lockedUntil: Timestamp.optional(),
  /** draw_impossible: the players whose rules cannot be satisfied. */
  playerIds: z.array(Id).optional(),
});
export const ErrorReply = z.strictObject({ ok: z.literal(false), error: ApiError });
export const okReply = <T extends z.ZodType>(data: T) =>
  z.strictObject({ ok: z.literal(true), data });

// ---------- every route ----------

const route = <
  M extends "GET" | "POST" | "PUT" | "PATCH",
  Q extends z.ZodType,
  R extends z.ZodType,
>(
  method: M,
  path: string,
  request: Q,
  reply: R,
) => ({ method, path, request, reply });

export const routes = {
  createRoom: route("POST", "/api/rooms", CreateRoomRequest, Me),
  getRoom: route("GET", "/api/rooms/[code]", Empty, RoomSummary),
  login: route("POST", "/api/rooms/[code]/login", LoginRequest, Me),
  logout: route("POST", "/api/logout", Empty, Empty),
  getSettings: route("GET", "/api/rooms/[code]/settings", Empty, RoomSettings),
  updateRoom: route("PATCH", "/api/rooms/[code]", UpdateRoomRequest, RoomSettings),
  lockRoom: route("POST", "/api/rooms/[code]/lock", Empty, RoomSummary),
  getMe: route("GET", "/api/me", Empty, Me),
  switchPlayer: route("POST", "/api/me/switch", SwitchPlayerRequest, Me),
  putWishlist: route("PUT", "/api/me/wishlist", PutWishlistRequest, WishlistReply),
  revealMonito: route("POST", "/api/me/reveal", Empty, MyMonito),
  getHula: route("GET", "/api/me/hula", Empty, HulaView),
  sendHint: route("POST", "/api/me/hint", SendHintRequest, SendHintReply),
  setGuess: route("POST", "/api/me/guess", SetGuessRequest, SetGuessReply),
  putLiham: route("PUT", "/api/me/liham", PutLihamRequest, LihamReply),
  getKeepsake: route("GET", "/api/me/keepsake", Empty, MyKeepsake),
  listHints: route("GET", "/api/rooms/[code]/hints", Empty, ModeratedHints),
  hideHint: route("PATCH", "/api/rooms/[code]/hints/[hintId]", HideHintRequest, ModeratedHint),
  getReveal: route("GET", "/api/rooms/[code]/reveal", Empty, RevealState),
  nextReveal: route("POST", "/api/rooms/[code]/reveal/next", RevealNextRequest, RevealState),
  getLeaderboard: route("GET", "/api/rooms/[code]/leaderboard", Empty, Leaderboard),
  cronHula: route("GET", "/api/cron/hula", Empty, CronHulaReply),
  health: route("GET", "/api/health", Empty, HealthReply),
} as const;

// ---------- types ----------

export type RouteName = keyof typeof routes;
/** What a caller passes in (defaults still optional). */
export type RequestOf<N extends RouteName> = z.input<(typeof routes)[N]["request"]>;
export type ReplyOf<N extends RouteName> = z.output<(typeof routes)[N]["reply"]>;

export type RoomStatus = z.infer<typeof RoomStatus>;
export type RevealStep = z.infer<typeof RevealStep>;
export type PlayerRef = z.infer<typeof PlayerRef>;
export type PlayerSummary = z.infer<typeof PlayerSummary>;
export type RoomSummary = z.infer<typeof RoomSummary>;
export type WishInput = z.infer<typeof WishInput>;
export type Wish = z.infer<typeof Wish>;
export type BlockedPair = z.infer<typeof BlockedPair>;
export type Prompt = z.infer<typeof Prompt>;
export type RoomSettings = z.infer<typeof RoomSettings>;
export type Me = z.infer<typeof Me>;
export type MyKeepsake = z.infer<typeof MyKeepsake>;
export type MyMonito = z.infer<typeof MyMonito>;
export type ReceivedHint = z.infer<typeof ReceivedHint>;
export type HulaView = z.infer<typeof HulaView>;
export type ModeratedHint = z.infer<typeof ModeratedHint>;
export type RevealCard = z.infer<typeof RevealCard>;
export type RevealState = z.infer<typeof RevealState>;
export type LeaderboardEntry = z.infer<typeof LeaderboardEntry>;
export type Leaderboard = z.infer<typeof Leaderboard>;
export type RealtimePing = z.infer<typeof RealtimePing>;
export type ErrorCode = z.infer<typeof ErrorCode>;
export type ApiErrorBody = z.infer<typeof ApiError>;
