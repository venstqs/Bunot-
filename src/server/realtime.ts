import "server-only";
import { waitUntil } from "@vercel/functions";
import { RealtimePing, roomChannel } from "@/lib/contract";

/**
 * Tells open screens to refetch. Carries no names or pairs. Best effort: screens also poll,
 * so a lost ping only costs a few seconds.
 */
export function ping(code: string, type: RealtimePing["type"]) {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return;
  const payload = RealtimePing.parse({ type });
  const send = fetch(`${url}/realtime/v1/api/broadcast`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      apikey: key,
      // Old-style keys are JWTs and go here too; new sb_secret_ keys must not.
      ...(key.startsWith("ey") ? { authorization: `Bearer ${key}` } : {}),
    },
    body: JSON.stringify({
      messages: [{ topic: roomChannel(code), event: "ping", payload, private: false }],
    }),
    signal: AbortSignal.timeout(5_000),
  }).then(
    (res) => {
      if (!res.ok) console.error("realtime ping refused", res.status);
    },
    (error: unknown) => console.error("realtime ping failed", String(error)),
  );
  waitUntil(send);
}
