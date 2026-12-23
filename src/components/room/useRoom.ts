"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiRequestError } from "@/lib/api-client";
import { roomChannel, type Me, type RoomSummary } from "@/lib/contract";

export const errorText = (error: unknown) =>
  error instanceof ApiRequestError ? error.message : "Something went wrong. Please try again.";

/** Calls `refresh` when the room changes: on a realtime ping, on a timer, and on coming back. */
export function useLive(code: string, refresh: () => void, everyMs: number) {
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);

  useEffect(() => {
    const run = () => {
      if (!document.hidden) latest.current();
    };
    const timer = window.setInterval(run, everyMs);
    document.addEventListener("visibilitychange", run);
    window.addEventListener("online", run);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", run);
      window.removeEventListener("online", run);
    };
  }, [everyMs]);

  useEffect(() => {
    // Only this public key and channel name: the browser never reads a table.
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    let stop = () => {};
    let cancelled = false;
    void import("@supabase/realtime-js").then(
      ({ RealtimeClient }) => {
        if (cancelled) return;
        const client = new RealtimeClient(`${url.replace(/^http/, "ws")}/realtime/v1`, {
          params: { apikey: key },
        });
        client
          .channel(roomChannel(code))
          .on("broadcast", { event: "ping" }, () => latest.current())
          .subscribe();
        stop = () => void client.disconnect();
      },
      () => {}, // The timer still keeps the screen fresh.
    );
    return () => {
      cancelled = true;
      stop();
    };
  }, [code]);
}

export type RoomView =
  | { state: "loading" }
  | { state: "error"; message: string; missing: boolean }
  | { state: "out"; room: RoomSummary }
  | { state: "in"; me: Me };

export function useRoom(code: string) {
  const [view, setView] = useState<RoomView>({ state: "loading" });
  /** Goes up on every refresh, so parts of the screen know to refetch their own data. */
  const [version, setVersion] = useState(0);
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    // A slow reply must not replace something newer, like a sign-in that finished meanwhile.
    const mine = ++latest.current;
    try {
      const me = await api.getMe().catch((error: unknown) => {
        if (error instanceof ApiRequestError && error.code === "unauthorized") return null;
        throw error;
      });
      // This phone may be logged in to another family's room.
      const next: RoomView =
        me?.room.code === code ? { state: "in", me } : { state: "out", room: await api.getRoom(code) };
      if (mine !== latest.current) return;
      setView(next);
      setVersion((v) => v + 1);
    } catch (error) {
      if (mine !== latest.current) return;
      const missing = error instanceof ApiRequestError && error.code === "not_found";
      // A dropped connection should not wipe a screen that is already showing.
      setView((old) =>
        old.state === "in" || (old.state === "out" && !missing)
          ? old
          : { state: "error", message: errorText(error), missing },
      );
    }
  }, [code]);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  const status = view.state === "in" ? view.me.room.status : null;
  useLive(code, refresh, status === "reveal" ? 4_000 : 20_000);

  const setMe = useCallback((me: Me) => {
    latest.current++;
    setView({ state: "in", me });
    setVersion((v) => v + 1);
  }, []);
  return { view, version, refresh, setMe };
}
