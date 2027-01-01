"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Ev = { t: number; type: "visit" | "click"; path: string; label?: string };

const KEY = "pneuma.device";
let memoryId = "";

const newId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);

/** A random ID for this browser, kept in two places so that clearing one does not create a "new" device. */
function deviceId(): string {
  if (memoryId) return memoryId;
  let id = "";
  try {
    id = localStorage.getItem(KEY) ?? "";
  } catch {
    /* storage blocked */
  }
  id ||= document.cookie.match(/(?:^|; )pneuma\.device=([^;]+)/)?.[1] ?? "";
  id ||= newId();
  memoryId = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage blocked: the cookie or memory copy is used */
  }
  document.cookie = `${KEY}=${id}; path=/; max-age=31536000; SameSite=Lax`;
  return id;
}

/** The owner can switch off counting for their own device on the Analytics page. */
function optedOut(): boolean {
  try {
    return localStorage.getItem("pneuma.notrack") === "1";
  } catch {
    return false;
  }
}

type Hints = { getHighEntropyValues(keys: string[]): Promise<{ model?: string; platformVersion?: string }> };
let model = "";
let platformVersion = "";

function loadHints() {
  const data = (navigator as Navigator & { userAgentData?: Hints }).userAgentData;
  data
    ?.getHighEntropyValues(["model", "platformVersion"])
    .then((v) => {
      model = (v.model ?? "").replace(/[;=|]/g, "");
      platformVersion = v.platformVersion ?? "";
    })
    .catch(() => {});
}

const deviceInfo = () =>
  [
    `sw=${window.screen.width}`,
    `sh=${window.screen.height}`,
    `dpr=${Math.round(window.devicePixelRatio * 100) / 100}`,
    `touch=${navigator.maxTouchPoints}`,
    `auto=${navigator.webdriver ? 1 : 0}`,
    model && `model=${model}`,
    platformVersion && `pv=${platformVersion}`,
  ]
    .filter(Boolean)
    .join(";");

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
    loadHints();
    const flush = () => {
      if (queue.current.length === 0) return;
      const events = queue.current.splice(0, 50);
      if (optedOut()) return;
      const body = JSON.stringify({ deviceId: deviceId(), events, sentAt: Date.now(), info: deviceInfo() });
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
