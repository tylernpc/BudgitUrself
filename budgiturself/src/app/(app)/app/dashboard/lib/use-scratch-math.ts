"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseScratch, type ScratchMath } from "./scratch-math";

const CHANGED = "scratch-math";
/** Holds the math for this visit when the browser refuses to store it. */
const unsaved = new Map<string, string>();

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function read(key: string): string | null {
  try {
    return unsaved.get(key) ?? localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** Kept on this device until cleared. It never reaches the database. */
export function useScratchMath(userId: string) {
  const key = `scratch-math:${userId}`;
  const saved = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  const math = useMemo(() => parseScratch(saved), [saved]);

  const setMath = (next: ScratchMath) => {
    const text = JSON.stringify(next);
    try {
      localStorage.setItem(key, text);
      unsaved.delete(key);
    } catch {
      unsaved.set(key, text);
    }
    window.dispatchEvent(new Event(CHANGED));
  };

  return [math, setMath] as const;
}
