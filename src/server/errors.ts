import "server-only";
import type { ApiErrorBody, ErrorCode } from "@/lib/contract";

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

type Extra = Omit<ApiErrorBody, "code" | "message">;

/** Thrown anywhere in server code; the route wrapper turns it into an error reply. */
export class AppError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;
  constructor(code: ErrorCode, message: string, extra: Extra = {}) {
    super(message);
    this.status = httpStatus[code];
    this.body = { code, message, ...extra };
  }
}

export function fail(code: ErrorCode, message: string, extra?: Extra): never {
  throw new AppError(code, message, extra);
}
