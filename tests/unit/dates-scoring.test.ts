import { sleepsUntil } from "@/components/lib/format";
import { describe, expect, it } from "vitest";
import { MOCK_HULA_DAYS, mockAssignments, mockGuesses, mockHints, mockPlayers } from "@/lib/mocks/data";
import { fitHulaDays, hulaDayOn, localToday } from "@/server/dates";
import { finalGuess, score } from "@/server/scoring";

describe("Hula days", () => {
  it("uses the room's timezone, not UTC", () => {
    const lateInUtc = new Date("2027-12-18T17:00:00Z"); // 1 a.m. on the 19th in Manila
    expect(localToday("Asia/Manila", lateInUtc)).toBe("2027-12-19");
    expect(localToday("America/Los_Angeles", lateInUtc)).toBe("2027-12-18");
  });

  it("opens the days before the exchange and holds the last one", () => {
    const day = (today: string) => hulaDayOn(today, "2027-12-24", 5);
    expect(["2027-12-01", "2027-12-18", "2027-12-19", "2027-12-23", "2027-12-24", "2028-01-02"].map(day))
      .toEqual([0, 0, 1, 5, 5, 5]);
    expect(hulaDayOn("2027-12-30", "2028-01-02", 5)).toBe(3);
  });

  it("shortens the week for a late draw, so day 1 is today", () => {
    for (const today of ["2027-12-21", "2027-12-23", "2027-12-24"]) {
      const days = fitHulaDays(today, "2027-12-24", 5);
      expect(hulaDayOn(today, "2027-12-24", days)).toBe(1);
    }
    expect(fitHulaDays("2027-12-01", "2027-12-24", 5)).toBe(5);
  });

  it("never opens a week in a room that skips it", () => {
    expect(fitHulaDays("2027-12-24", "2027-12-24", 0)).toBe(0);
    expect(hulaDayOn("2027-12-30", "2027-12-24", 0)).toBe(0);
  });
});

describe("the countdown", () => {
  it("counts sleeps in the room's timezone", () => {
    const now = new Date("2026-12-22T16:30:00Z"); // Already the 23rd in Manila.
    expect(sleepsUntil("2026-12-24", "Asia/Manila", now)).toBe(1);
    expect(sleepsUntil("2026-12-24", "America/New_York", now)).toBe(2);
    expect(sleepsUntil("2026-12-20", "Asia/Manila", now)).toBeLessThan(0);
  });

  it("still counts on phones that write every date as 12/23/2026", () => {
    const { prototype } = Intl.DateTimeFormat;
    const real = Object.getOwnPropertyDescriptor(prototype, "format")!;
    Object.defineProperty(prototype, "format", { ...real, get: () => () => "12/23/2026" });
    try {
      expect(sleepsUntil("2026-12-24", "Asia/Manila", new Date("2026-12-23T04:00:00Z"))).toBe(1);
      expect(sleepsUntil("2026-12-24", "Asia/Manila", new Date("2026-12-24T04:00:00Z"))).toBe(0);
    } finally {
      Object.defineProperty(prototype, "format", real);
    }
  });
});

describe("scoring", () => {
  const santaOf = new Map([...mockAssignments].map(([giver, receiver]) => [receiver, giver]));
  const input = {
    playerIds: mockPlayers.map((p) => p.id),
    shown: mockPlayers.map((p) => p.id),
    santaOf,
    guesses: mockGuesses,
    hints: mockHints,
    hulaDays: MOCK_HULA_DAYS,
  };
  const idOf = (name: string) => mockPlayers.find((p) => p.displayName === name)!.id;

  it("rewards early detectives, sneaky Santas and daily hints", () => {
    const scores = score(input);
    expect(scores.get(idOf("Aunt Luz"))!.detective).toBe(18); // right on all 5 days
    expect(scores.get(idOf("Grandpa Ben"))!.detective).toBe(10); // right on the last day only
    expect(scores.get(santaOf.get(idOf("Grandma Nena"))!)!.ninja).toBe(15); // 5 wrong guesses
    expect(scores.get(idOf("Joy"))!.consistent).toBe(0); // missed a day
    expect(scores.get(idOf("Mark"))!.consistent).toBe(5);
  });

  it("scores nothing from cards that have not been shown", () => {
    for (const s of score({ ...input, shown: [] }).values()) {
      expect(s).toEqual({ detective: 0, ninja: 0, consistent: 0 });
    }
  });

  it("takes the last guess made, and gives nothing for a wrong last guess", () => {
    const [a, b, c] = ["a", "b", "c"];
    const guesses = [
      { guesserId: a, santaId: b, day: 1 },
      { guesserId: a, santaId: c, day: 3 },
    ];
    expect(finalGuess(guesses, a)).toBe(c);
    const scores = score({
      playerIds: [a, b, c],
      shown: [a],
      santaOf: new Map([[a, b]]),
      guesses,
      hints: [],
      hulaDays: 3,
    });
    expect(scores.get(a)!.detective).toBe(0);
    expect(scores.get(b)!.ninja).toBe(3);
  });
});
