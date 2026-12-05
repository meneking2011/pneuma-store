"use client";

import { useEffect } from "react";
import { cleanCode, getRef, setRef } from "@/lib/affiliate/ref";

/** Notices ?ref=CODE in any link, remembers it in this browser and counts one click per code per day. */
export default function RefCapture() {
  useEffect(() => {
    const code = cleanCode(new URLSearchParams(window.location.search).get("ref") || "");
    if (!code) return;
    setRef(code);
    const key = `pneuma.refclick.${code}`;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (localStorage.getItem(key) === today) return;
      localStorage.setItem(key, today);
    } catch {
      /* ignore */
    }
    void fetch("/api/affiliate/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) }).catch(() => undefined);
    void getRef;
  }, []);
  return null;
}
