import "server-only";
import type { z } from "zod";
import {
  CONTRACT_VERSION,
  CONTRACT_VERSION_HEADER,
  routes,
  type ApiErrorBody,
  type RouteName,
} from "@/lib/contract";

const headers = {
  [CONTRACT_VERSION_HEADER]: CONTRACT_VERSION,
  "cache-control": "no-store",
};

/**
 * The only way a route handler sends data. The reply is checked against its strict
 * contract schema, so an unexpected field (a giver id, say) throws instead of leaking.
 */
export function sendOk<N extends RouteName>(name: N, data: z.input<(typeof routes)[N]["reply"]>) {
  return Response.json({ ok: true, data: routes[name].reply.parse(data) }, { headers });
}

export function sendError(status: number, error: ApiErrorBody) {
  return Response.json({ ok: false, error }, { status, headers });
}
