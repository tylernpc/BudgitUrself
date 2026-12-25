"use client";

import { useSyncExternalStore } from "react";
import { monthKey } from "@/lib/budget/month";

/** An installed app can sit in the background for days, so look again whenever it comes back. */
function subscribe(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

const snapshot = () => {
  const now = new Date();
  return `${monthKey(now)}-${now.getDate()}`;
};

/** Today on this device, or null on the server, which cannot know the user's time zone. */
export function useToday(): { month: string; day: number } | null {
  const today = useSyncExternalStore(subscribe, snapshot, () => null);
  return today ? { month: today.slice(0, 7), day: Number(today.slice(8)) } : null;
}
