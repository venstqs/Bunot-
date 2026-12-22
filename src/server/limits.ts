import "server-only";
import type { Sql } from "./db";
import { fail } from "./errors";
import { keyedHash } from "./secrets";

/** Per caller address. Generous on purpose: a whole family can share one Wi-Fi. */
const RULES = {
  createRoom: { max: 10, minutes: 60 },
  getRoom: { max: 600, minutes: 10 },
  login: { max: 150, minutes: 15 },
} as const;

export async function rateLimit(q: Sql, req: Request, action: keyof typeof RULES) {
  const { max, minutes } = RULES[action];
  // Vercel sets this header itself, so a caller cannot fake it there.
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();
  const { rows } = await q.query<{ count: number }>(
    `insert into rate_limits as r (key, window_start, count) values ($1, $2::timestamptz, 1)
     on conflict (key) do update set
       count = case when r.window_start < $3::timestamptz then 1 else r.count + 1 end,
       window_start = case when r.window_start < $3::timestamptz
         then excluded.window_start else r.window_start end
     returning count`,
    [
      keyedHash("rate-limit", `${action} ${ip}`),
      new Date(now).toISOString(),
      new Date(now - minutes * 60_000).toISOString(),
    ],
  );
  if (rows[0]!.count > max) {
    fail("rate_limited", "Too many tries. Wait a few minutes, then try again.");
  }
}
