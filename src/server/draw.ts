import "server-only";

export type DrawResult =
  /** Each player gives to the next one, and the last gives to the first. */
  | { ok: true; cycle: string[] }
  /** `stuck`: players whose own rules already make it impossible. May be empty. */
  | { ok: false; stuck: string[] };

const RANDOM_TRIES = 500;
const RESTARTS = 30;
const STEPS_PER_RESTART = 3_000;
/** Up to this size an exact search settles whether a cycle exists. */
const EXACT_MAX = 16;

/** Uniform integer in [0, max), without modulo bias. */
export function randomInt(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0]! >= limit);
  return buffer[0]! % max;
}

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** One gift cycle through everyone. `mayGive` must be false for blocked pairs. */
export function draw(
  ids: readonly string[],
  mayGive: (giver: string, receiver: string) => boolean,
): DrawResult {
  const n = ids.length;
  if (n < 3) return { ok: false, stuck: [] };
  const can = ids.map((g, i) => ids.map((r, j) => i !== j && mayGive(g, r)));

  const stuck = ids.filter((_, i) => {
    const gives = can[i]!.flatMap((ok, j) => (ok ? [j] : []));
    const gets = can.flatMap((row, j) => (row[i] ? [j] : []));
    // With only one possible partner, giver and receiver would be the same person.
    return gives.length === 0 || gets.length === 0 || new Set([...gives, ...gets]).size < 2;
  });
  if (stuck.length > 0) return { ok: false, stuck };

  const everyone = ids.map((_, i) => i);
  const done = (order: number[]): DrawResult => ({ ok: true, cycle: order.map((i) => ids[i]!) });

  for (let t = 0; t < RANDOM_TRIES; t++) {
    const order = shuffle(everyone);
    if (order.every((from, k) => can[from]![order[(k + 1) % n]!])) return done(order);
  }
  for (let t = 0; t < RESTARTS; t++) {
    const order = backtrack(can, randomInt(n));
    if (order) return done(order);
  }
  if (n <= EXACT_MAX) {
    const order = exact(can);
    if (order) return done(order);
  }
  return { ok: false, stuck: [] };
}

/** Depth-first search that visits the hardest-to-reach players first. */
function backtrack(can: boolean[][], start: number): number[] | null {
  const n = can.length;
  const used = new Array<boolean>(n).fill(false);
  const path = [start];
  used[start] = true;
  let steps = 0;

  const extend = (): boolean => {
    const at = path[path.length - 1]!;
    if (path.length === n) return can[at]![start]!;
    if (++steps > STEPS_PER_RESTART) return false;
    const free = can.flatMap((_, i) => (used[i] ? [] : [i]));
    // Someone left must close the circle, and everyone left still needs a possible giver.
    if (!free.some((i) => can[i]![start])) return false;
    const waysIn = new Map(
      free.map((i) => [i, free.filter((j) => can[j]![i]).length + (can[at]![i] ? 1 : 0)]),
    );
    if ([...waysIn.values()].includes(0)) return false;
    const hardness = (i: number) =>
      Math.min(waysIn.get(i)!, free.filter((j) => can[i]![j]).length);
    const next = shuffle(free.filter((i) => can[at]![i]))
      .map((i) => [hardness(i), i] as const)
      .sort((a, b) => a[0] - b[0]);
    for (const [, i] of next) {
      used[i] = true;
      path.push(i);
      if (extend()) return true;
      path.pop();
      used[i] = false;
      if (steps > STEPS_PER_RESTART) return false;
    }
    return false;
  };
  return extend() ? path : null;
}

/** Held-Karp reachability: ends[mask] holds the players a path over `mask` can end on. */
function exact(can: boolean[][]): number[] | null {
  const n = can.length;
  const giversOf = can.map((_, i) =>
    can.reduce((bits, row, j) => (row[i] ? bits | (1 << j) : bits), 0),
  );
  const full = (1 << n) - 1;
  const ends = new Int32Array(1 << n);
  ends[1] = 1;
  for (let mask = 3; mask <= full; mask += 2) {
    for (let i = 1; i < n; i++) {
      if (mask & (1 << i) && ends[mask ^ (1 << i)]! & giversOf[i]!) ends[mask]! |= 1 << i;
    }
  }
  let candidates = ends[full]! & giversOf[0]!;
  if (!candidates) return null;
  const order: number[] = [];
  let mask = full;
  while (mask !== 1) {
    const i = 31 - Math.clz32(candidates);
    order.push(i);
    mask ^= 1 << i;
    candidates = ends[mask]! & giversOf[i]!;
  }
  return [0, ...order.reverse()];
}
