import {
  ErrorReply,
  okReply,
  routes,
  type ApiErrorBody,
  type ReplyOf,
  type RequestOf,
  type RouteName,
} from "./contract";

/** Every failed call throws this, from the real API and from the mocks alike. */
export class ApiRequestError extends Error {
  readonly code: ApiErrorBody["code"];
  constructor(
    readonly status: number,
    readonly detail: ApiErrorBody,
  ) {
    super(detail.message);
    this.name = "ApiRequestError";
    this.code = detail.code;
  }
}

export type PathParams = { code?: string; hintId?: string };

/** Carries one validated request and returns the raw reply data. */
export type Transport = (name: RouteName, params: PathParams, body: unknown) => Promise<unknown>;

const internal = (message: string): ApiErrorBody => ({ code: "internal", message });

export const fetchTransport: Transport = async (name, params, body) => {
  const { method, path, reply } = routes[name];
  const url = path.replace(/\[(\w+)\]/g, (_, key: keyof PathParams) =>
    encodeURIComponent(params[key] ?? ""),
  );
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: "same-origin",
      cache: "no-store",
      ...(method === "GET"
        ? {}
        : { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiRequestError(0, internal("No connection. Please try again."));
  }
  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = ErrorReply.safeParse(json);
    throw new ApiRequestError(
      res.status,
      parsed.success ? parsed.data.error : internal("Something went wrong. Please try again."),
    );
  }
  const parsed = okReply(reply).safeParse(json);
  if (!parsed.success) {
    throw new ApiRequestError(res.status, internal(`Reply of ${name} does not match the contract`));
  }
  return parsed.data.data;
};

export function createApiClient(transport: Transport = fetchTransport) {
  async function call<N extends RouteName>(
    name: N,
    params: PathParams,
    body: RequestOf<N>,
  ): Promise<ReplyOf<N>> {
    const request = routes[name].request.safeParse(body);
    if (!request.success) {
      const issue = request.error.issues[0];
      throw new ApiRequestError(400, {
        code: "bad_request",
        message: issue ? `${issue.path.join(".") || "request"}: ${issue.message}` : "Bad request",
      });
    }
    return routes[name].reply.parse(await transport(name, params, request.data)) as ReplyOf<N>;
  }

  return {
    createRoom: (body: RequestOf<"createRoom">) => call("createRoom", {}, body),
    getRoom: (code: string) => call("getRoom", { code }, {}),
    login: (code: string, body: RequestOf<"login">) => call("login", { code }, body),
    logout: () => call("logout", {}, {}),
    getSettings: (code: string) => call("getSettings", { code }, {}),
    updateRoom: (code: string, body: RequestOf<"updateRoom">) => call("updateRoom", { code }, body),
    lockRoom: (code: string) => call("lockRoom", { code }, {}),
    getMe: () => call("getMe", {}, {}),
    switchPlayer: (body: RequestOf<"switchPlayer">) => call("switchPlayer", {}, body),
    putWishlist: (body: RequestOf<"putWishlist">) => call("putWishlist", {}, body),
    revealMonito: () => call("revealMonito", {}, {}),
    getHula: () => call("getHula", {}, {}),
    sendHint: (body: RequestOf<"sendHint">) => call("sendHint", {}, body),
    setGuess: (body: RequestOf<"setGuess">) => call("setGuess", {}, body),
    putLiham: (body: RequestOf<"putLiham">) => call("putLiham", {}, body),
    getKeepsake: () => call("getKeepsake", {}, {}),
    listHints: (code: string) => call("listHints", { code }, {}),
    hideHint: (code: string, hintId: string, body: RequestOf<"hideHint">) =>
      call("hideHint", { code, hintId }, body),
    getReveal: (code: string) => call("getReveal", { code }, {}),
    nextReveal: (code: string, body: RequestOf<"nextReveal">) => call("nextReveal", { code }, body),
    getLeaderboard: (code: string) => call("getLeaderboard", { code }, {}),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** The real API. For screens without a backend, use createMockClient from "@/lib/mocks". */
export const api: ApiClient = createApiClient();
