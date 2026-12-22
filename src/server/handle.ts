import "server-only";
import type { z } from "zod";
import { RoomCode, routes, type RouteName } from "@/lib/contract";
import { getDb, type Db } from "./db";
import { AppError, fail } from "./errors";
import { sendError, sendOk } from "./reply";

type Params = { code?: string; hintId?: string };
export type Context<N extends RouteName> = {
  req: Request;
  db: Db;
  body: z.output<(typeof routes)[N]["request"]>;
  /** Valid and uppercase; empty on routes without [code]. */
  code: string;
  hintId: string;
  setCookie(value: string): void;
};
type Reply<N extends RouteName> = z.input<(typeof routes)[N]["reply"]>;

const MAX_BODY = 200_000;

/** SameSite cookies already stop most forged requests; this stops the rest. */
function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!URL.canParse(origin) || new URL(origin).host !== host) {
    fail("forbidden", "This request came from another site.");
  }
}

async function readBody(req: Request): Promise<unknown> {
  if (!req.headers.get("content-type")?.startsWith("application/json")) {
    fail("bad_request", "Send JSON.");
  }
  const text = await req.text();
  if (text.length > MAX_BODY) fail("bad_request", "That is too much data.");
  try {
    return JSON.parse(text);
  } catch {
    return fail("bad_request", "That is not valid JSON.");
  }
}

/** Wraps every route: checks the request against the contract, runs it, checks the reply. */
export function handle<N extends RouteName>(name: N, run: (ctx: Context<N>) => Promise<Reply<N>>) {
  return async (req: Request, route?: { params: Promise<Params> }): Promise<Response> => {
    try {
      const { method, request, path } = routes[name];
      if (method !== "GET") checkOrigin(req);
      const parsed = request.safeParse(method === "GET" ? {} : await readBody(req));
      if (!parsed.success) {
        const issue = parsed.error.issues[0]!;
        fail("bad_request", `${issue.path.join(".") || "request"}: ${issue.message}`);
      }
      const params = (await route?.params) ?? {};
      const code = RoomCode.safeParse(params.code);
      if (path.includes("[code]") && !code.success) fail("not_found", "No room has that code.");
      const cookies: string[] = [];
      const data = await run({
        req,
        db: await getDb(),
        body: parsed.data as Context<N>["body"],
        code: code.data ?? "",
        hintId: params.hintId ?? "",
        setCookie: (value) => cookies.push(value),
      });
      const res = sendOk(name, data);
      for (const value of cookies) res.headers.append("set-cookie", value);
      return res;
    } catch (error) {
      if (error instanceof AppError) return sendError(error.status, error.body);
      // Never log the error object itself: a database error can carry a row's private values.
      const { name: kind, message } = error instanceof Error ? error : new Error(String(error));
      const code = (error as { code?: unknown } | null)?.code;
      console.error(JSON.stringify({ level: "error", route: name, kind, code, message }));
      return sendError(500, {
        code: "internal",
        message: "Something went wrong. Please try again.",
      });
    }
  };
}
