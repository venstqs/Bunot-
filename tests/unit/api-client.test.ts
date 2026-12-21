import { afterEach, describe, expect, it, vi } from "vitest";
import { GET as health } from "@/app/api/health/route";
import { api } from "@/lib/api-client";
import { CONTRACT_VERSION, CONTRACT_VERSION_HEADER } from "@/lib/contract";

const respond = (body: unknown, status = 200) => {
  const fetchMock = vi.fn(async () => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
};
afterEach(() => vi.unstubAllGlobals());

describe("api client", () => {
  it("sends the right method, path and body", async () => {
    const hint = { id: "00000000-0000-4000-8000-000000000001", day: 1, text: "hi", hidden: true };
    const fetchMock = respond({ ok: true, data: hint });
    await expect(api.hideHint("PASKX", hint.id, { hidden: true })).resolves.toEqual(hint);
    expect(fetchMock).toHaveBeenCalledWith(
      `/api/rooms/PASKX/hints/${hint.id}`,
      expect.objectContaining({ method: "PATCH", body: '{"hidden":true}' }),
    );
  });

  it("surfaces server errors with their details", async () => {
    respond({ ok: false, error: { code: "wrong_pin", message: "No", attemptsLeft: 2 } }, 401);
    await expect(api.getMe()).rejects.toMatchObject({
      status: 401,
      code: "wrong_pin",
      detail: { attemptsLeft: 2 },
    });
  });

  it("rejects a reply that breaks the contract", async () => {
    respond({ ok: true, data: { day: 1, text: "hi", giverId: "x" } });
    await expect(api.sendHint({ text: "hi" })).rejects.toMatchObject({ code: "internal" });
  });

  it("does not send an invalid request", async () => {
    const fetchMock = respond({});
    await expect(api.sendHint({ text: "x".repeat(141) })).rejects.toMatchObject({
      code: "bad_request",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("turns an HTML error page and a dead network into readable errors", async () => {
    vi.stubGlobal("fetch", async () => new Response("<html>", { status: 502 }));
    await expect(api.getMe()).rejects.toMatchObject({ status: 502, code: "internal" });
    vi.stubGlobal("fetch", async () => Promise.reject(new TypeError("offline")));
    await expect(api.getMe()).rejects.toMatchObject({ status: 0, code: "internal" });
  });
});

describe("GET /api/health", () => {
  it("reports the contract version and is never cached", async () => {
    const res = health();
    expect(await res.json()).toEqual({ ok: true, data: { contractVersion: CONTRACT_VERSION } });
    expect(res.headers.get(CONTRACT_VERSION_HEADER)).toBe(CONTRACT_VERSION);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });
});
