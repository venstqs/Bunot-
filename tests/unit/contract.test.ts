import { describe, expect, it } from "vitest";
import {
  CreateRoomRequest,
  HulaView,
  Me,
  ModeratedHint,
  PlayerSummary,
  ReceivedHint,
  RealtimePing,
  RevealCard,
  RevealState,
  RoomCode,
  WishInput,
} from "@/lib/contract";
import { sendOk } from "@/server/reply";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const player = { id: id(1), displayName: "Bea" };
const other = { id: id(2), displayName: "Paolo" };

describe("the contract has no room for secrets", () => {
  const guessCard = { step: "guess", index: 0, player, finalGuess: null };
  const santaCard = { ...guessCard, step: "santa", santa: other, guessedRight: false };
  const moderated = { id: id(3), day: 1, text: "hi", hidden: false };
  const summary = { ...player, isOrganizer: false, isKid: false, hasJoined: true };
  const cases = [
    ["a hint's giver", ReceivedHint, { day: 1, hidden: false, text: "hi" }, { giverId: id(2) }],
    ["a hidden hint's text", ReceivedHint, { day: 1, hidden: true }, { text: "hi" }],
    ["a moderated hint's giver", ModeratedHint, moderated, { giverId: id(2) }],
    ["a moderated hint's receiver", ModeratedHint, moderated, { receiverId: id(2) }],
    ["the Santa on a guess card", RevealCard, guessCard, { santa: other }],
    ["the Liham on a santa card", RevealCard, santaCard, { liham: "hi" }],
    ["the reveal order", RevealState, { phase: "not_started", total: 3 }, { order: [id(1)] }],
    ["PIN fields on a player", PlayerSummary, summary, { pinHash: "x" }],
    ["a name on a realtime ping", RealtimePing, { type: "reveal-step" }, { player }],
  ] as const;

  it.each(cases)("rejects %s", (_, schema, valid, secret) => {
    expect(schema.safeParse(valid).success).toBe(true);
    expect(schema.safeParse({ ...valid, ...secret }).success).toBe(false);
  });

  it("names no giver, receiver or Santa field in the player's own views", () => {
    for (const schema of [Me, HulaView]) {
      expect(Object.keys(schema.shape).join()).not.toMatch(/giver|receiver|santa|assignment/i);
    }
  });

  it("makes the server throw rather than send an unexpected field", () => {
    const leaky = { day: 1, text: "hi", giverId: id(2) };
    expect(() => sendOk("sendHint", leaky)).toThrow();
  });
});

describe("inputs", () => {
  const base = {
    name: "Pasko",
    budgetPhp: 500,
    exchangeDate: "2027-12-24",
    organizer: { displayName: "Aunt Baby", pin: "1234" },
    players: [{ displayName: "Bea" }, { displayName: "Paolo" }],
  };

  it("fills in defaults", () => {
    expect(CreateRoomRequest.parse(base)).toMatchObject({
      hulaDays: 5,
      timezone: "Asia/Manila",
      blockedPairs: [],
    });
  });

  it.each([
    ["duplicate names", { players: [{ displayName: "bea" }, { displayName: "Bea " }] }],
    ["a block on a stranger", { blockedPairs: [["Bea", "Nobody"]] }],
    ["a self-block", { blockedPairs: [["Bea", "bea"]] }],
    ["an impossible date", { exchangeDate: "2027-02-30" }],
    ["an unknown timezone", { timezone: "Mars/Olympus" }],
    ["a short PIN", { organizer: { displayName: "Aunt Baby", pin: "123" } }],
  ])("rejects %s", (_, change) => {
    expect(CreateRoomRequest.safeParse({ ...base, ...change }).success).toBe(false);
  });

  it("accepts lowercase room codes but not look-alike letters", () => {
    expect(RoomCode.parse(" paskx ")).toBe("PASKX");
    expect(RoomCode.safeParse("LOLIO").success).toBe(false);
  });

  it("only allows web links on wishes", () => {
    const wish = { title: "Bag", note: null };
    expect(WishInput.safeParse({ ...wish, url: "https://example.com" }).success).toBe(true);
    expect(WishInput.safeParse({ ...wish, url: "javascript:alert(1)" }).success).toBe(false);
  });
});
