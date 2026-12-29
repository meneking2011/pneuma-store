"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/**
 * Defers the WebGL SiteBackdrop until after first paint / idle.
 * Shows nothing (CSS gradient from store.css remains) until ready.
 * Keeps the exact same visual once started.
 */
const SiteBackdrop = dynamic(() => import("./SiteBackdrop"), {
  ssr: false,
  loading: () => null,
});

export default function LazyBackdrop() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setReady(true);
    };

    // Prefer idle callback so we don't compete with first paint / LCP.
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const t = window.setTimeout(start, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  if (!ready) return null;
  return <SiteBackdrop />;
}
