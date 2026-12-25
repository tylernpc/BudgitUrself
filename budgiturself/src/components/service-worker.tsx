"use client";

import { useEffect } from "react";

/** Registers `public/sw.js`. Production only, so it never sits between the dev server and a page. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      // Installing still works without it; only the offline page is lost.
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return null;
}
