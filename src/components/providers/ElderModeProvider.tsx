"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const STORAGE_KEY = "bunot:elder-mode";

type ElderModeContextValue = {
  isElder: boolean;
  toggleElder: () => void;
  setElder: (next: boolean) => void;
};

const ElderModeContext = createContext<ElderModeContextValue | null>(null);

export function ElderModeProvider({ children }: { children: ReactNode }) {
  const [isElder, setIsElder] = useState(false);

  // Hydrate preference after mount so SSR and initial client render match.
  useEffect(() => {
    document.documentElement.dataset.ready = "true"; // The app runs in this browser.
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY) === "true";
      document.documentElement.dataset.elder = saved ? "true" : "false";
      if (saved) {
        // Defer state update to next microtask to satisfy strict React lint rules.
        queueMicrotask(() => setIsElder(true));
      }
    } catch {
      document.documentElement.dataset.elder = "false";
    }
  }, []);

  const setElder = useCallback((next: boolean) => {
    setIsElder(next);
    document.documentElement.dataset.elder = next ? "true" : "false";
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
    } catch {
      // Ignore storage quota or private browsing errors.
    }
  }, []);

  const toggleElder = useCallback(() => {
    setIsElder((prev) => {
      const next = !prev;
      document.documentElement.dataset.elder = next ? "true" : "false";
      try {
        window.localStorage.setItem(STORAGE_KEY, next ? "true" : "false");
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ isElder, toggleElder, setElder }),
    [isElder, toggleElder, setElder],
  );

  return <ElderModeContext.Provider value={value}>{children}</ElderModeContext.Provider>;
}

export function useElderMode(): ElderModeContextValue {
  const ctx = useContext(ElderModeContext);
  if (!ctx) {
    throw new Error("useElderMode must be used inside ElderModeProvider");
  }
  return ctx;
}
