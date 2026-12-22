import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { draw } from "@/server/draw";

const names = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const rulesFrom = (pairs: [number, number][]) => {
  const blocked = new Set(pairs.flatMap(([a, b]) => [`p${a} p${b}`, `p${b} p${a}`]));
  return (g: string, r: string) => !blocked.has(`${g} ${r}`);
};

/** The rules from CLAUDE.md, checked on the result alone. */
function expectOneValidCycle(ids: string[], cycle: string[], mayGive: (g: string, r: string) => boolean) {
  const receiverOf = new Map(cycle.map((g, i) => [g, cycle[(i + 1) % cycle.length]!]));
  if (receiverOf.size !== ids.length) throw new Error("someone gives twice or never");
  if (new Set(receiverOf.values()).size !== ids.length) throw new Error("someone receives twice or never");
  for (const [g, r] of receiverOf) {
    if (g === r) throw new Error("someone drew themselves");
    if (!mayGive(g, r)) throw new Error("a blocked pair was drawn");
  }
  let at = ids[0]!;
  let steps = 0;
  do {
    at = receiverOf.get(at)!;
    steps += 1;
  } while (at !== ids[0] && steps <= ids.length);
  if (steps !== ids.length) throw new Error("more than one cycle");
}

function bruteForce(n: number, mayGive: (g: string, r: string) => boolean): boolean {
  const ids = names(n);
  const walk = (path: string[]): boolean =>
    path.length === n
      ? mayGive(path[n - 1]!, path[0]!)
      : ids.some((id) => !path.includes(id) && mayGive(path.at(-1)!, id) && walk([...path, id]));
  return walk([ids[0]!]);
}

const room = (min: number, max: number, blocksPerPlayer: number) =>
  fc.integer({ min, max }).chain((n) =>
    fc.record({
      n: fc.constant(n),
      pairs: fc.array(
        fc
          .tuple(fc.integer({ min: 0, max: n - 1 }), fc.integer({ min: 0, max: n - 1 }))
          .filter(([a, b]) => a !== b),
        { maxLength: Math.floor(n * blocksPerPlayer) },
      ),
    }),
  );

describe("the draw", () => {
  it("is one valid cycle in 10,000 random rooms of 3 to 80 players", () => {
    let drawn = 0;
    fc.assert(
      fc.property(room(3, 80, 1), ({ n, pairs }) => {
        const mayGive = rulesFrom(pairs);
        const result = draw(names(n), mayGive);
        if (result.ok) {
          drawn += 1;
          expectOneValidCycle(names(n), result.cycle, mayGive);
        } else if (n > 16) {
          // Above the exact-search size only a player's own rules may make it give up here.
          if (result.stuck.length === 0) throw new Error("gave up on a lightly blocked room");
        }
      }),
      { numRuns: 10_000 },
    );
    expect(drawn).toBeGreaterThan(9_000);
  }, 60_000);

  it("fails exactly when no cycle exists, against brute force", () => {
    fc.assert(
      fc.property(room(3, 7, 2.5), ({ n, pairs }) => {
        const mayGive = rulesFrom(pairs);
        return draw(names(n), mayGive).ok === bruteForce(n, mayGive);
      }),
      { numRuns: 1_500 },
    );
  }, 60_000);

  it("handles one-way rules, as last year's pairs are", () => {
    // Last year was p0 -> p1 -> p2 -> p0, so only the other direction is left.
    const last = new Set(["p0 p1", "p1 p2", "p2 p0"]);
    for (let i = 0; i < 50; i++) {
      const result = draw(names(3), (g, r) => !last.has(`${g} ${r}`));
      if (!result.ok) throw new Error("should draw");
      expectOneValidCycle(names(3), result.cycle, (g, r) => !last.has(`${g} ${r}`));
    }
  });

  it("names the players who cannot be placed", () => {
    const pairs = [1, 2, 3].map((i): [number, number] => [0, i]);
    expect(draw(names(5), rulesFrom(pairs))).toEqual({ ok: false, stuck: ["p0"] });
  });

  it("gives every receiver a fair chance", () => {
    const counts = new Map<string, number>();
    for (let i = 0; i < 6_000; i++) {
      const result = draw(names(5), () => true);
      if (!result.ok) throw new Error("should draw");
      const at = result.cycle.indexOf("p0");
      const receiver = result.cycle[(at + 1) % 5]!;
      counts.set(receiver, (counts.get(receiver) ?? 0) + 1);
    }
    // 1,500 expected each; 5 standard deviations is about 170.
    for (const id of ["p1", "p2", "p3", "p4"]) {
      expect(Math.abs(counts.get(id)! - 1_500)).toBeLessThan(170);
    }
  });
});
