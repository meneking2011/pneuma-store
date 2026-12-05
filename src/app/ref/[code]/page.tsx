"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { cleanCode, setRef } from "@/lib/affiliate/ref";

type Info = { valid: boolean; code?: string; discount?: number; name?: string };

export default function RefPage({ params }: { params: Promise<{ code: string }> }) {
  const code = cleanCode(use(params).code);
  const [info, setInfo] = useState<Info | null>(null);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch(`/api/affiliate/verify?code=${code}`)
      .then((r) => r.json())
      .then((j: Info) => {
        setInfo(j);
        if (j.valid) {
          setRef(code);
          const key = `pneuma.refclick.${code}`;
          const today = new Date().toISOString().slice(0, 10);
          try {
            if (localStorage.getItem(key) !== today) {
              localStorage.setItem(key, today);
              void fetch("/api/affiliate/click", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
            }
          } catch {
            /* ignore */
          }
        }
      })
      .catch(() => setInfo({ valid: false }));
  }, [code]);

  const link = typeof window !== "undefined" ? `${window.location.origin}/?ref=${code}` : `/?ref=${code}`;
  const copy = async (what: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(what === "code" ? code : link);
      setCopied(what);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      /* ignore */
    }
  };

  return (
    <main className="inner">
      <div className="aff-card glass">
        {info === null ? (
          <p>Checking your code…</p>
        ) : info.valid ? (
          <>
            <p className="aff-kicker">{info.name ? `${info.name} invited you` : "You were invited"}</p>
            <h1>{info.discount}% off your first order</h1>
            <div className="aff-code">{code}</div>
            <p>Your discount is saved. It is applied automatically at checkout.</p>
            <div className="aff-actions">
              <button className="btn-glass" onClick={() => copy("code")}>{copied === "code" ? "Copied ✓" : "Copy code"}</button>
              <button className="btn-glass" onClick={() => copy("link")}>{copied === "link" ? "Copied ✓" : "Copy link"}</button>
              <Link className="btn-glass btn-strong" href="/shop">Start shopping</Link>
            </div>
          </>
        ) : (
          <>
            <h1>This code is not valid</h1>
            <p>Check the spelling, or continue without a code.</p>
            <Link className="btn-glass btn-strong" href="/shop">Go to the shop</Link>
          </>
        )}
      </div>
    </main>
  );
}
