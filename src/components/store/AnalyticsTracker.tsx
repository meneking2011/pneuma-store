"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Ev = { t: number; type: "visit" | "click"; path: string; label?: string };

function deviceId(): string {
  try {
    let id = localStorage.getItem("pneuma.device");
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("pneuma.device", id);
    }
    return id;
  } catch {
    return "no-storage";
  }
}

/** Counts every page view and click (repeat visits from the same device all count). Batched and sent to /api/track. */
export default function AnalyticsTracker() {
  const pathname = usePathname();
  const queue = useRef<Ev[]>([]);
  const path = useRef(pathname);

  useEffect(() => {
    path.current = pathname;
    queue.current.push({ t: Date.now(), type: "visit", path: pathname });
  }, [pathname]);

  useEffect(() => {
    const flush = () => {
      if (queue.current.length === 0) return;
      const events = queue.current.splice(0, 50);
      const body = JSON.stringify({ deviceId: deviceId(), events });
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
        } else {
          void fetch("/api/track", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } });
        }
      } catch {
        /* analytics must never break the page */
      }
    };

    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("a,button,[role=button],input,select,summary") as HTMLElement | null;
      const label = el
        ? (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().replace(/\s+/g, " ").slice(0, 60)
        : "page";
      queue.current.push({ t: Date.now(), type: "click", path: path.current, label });
    };

    const timer = setInterval(flush, 5000);
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      clearInterval(timer);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  return null;
}
