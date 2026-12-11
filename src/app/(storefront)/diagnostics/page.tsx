"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { db } from "@/lib/firebase/client";

type Check = { url: string; status: string };

const exts = (base: string) => [`${base}.webm`, `${base}.mp4`];

/** Public self-check page: shows where products come from and whether each image/video file really loads. No secrets. */
export default function Diagnostics() {
  const { products, loading, isDemo } = useStore();
  const [checks, setChecks] = useState<Check[]>([]);
  const [webgl, setWebgl] = useState("checking");

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      const result = c.getContext("webgl") || c.getContext("experimental-webgl") ? "available" : "NOT available (posters are shown instead)";
      queueMicrotask(() => setWebgl(result));
    } catch {
      queueMicrotask(() => setWebgl("NOT available"));
    }
  }, []);

  useEffect(() => {
    if (loading) return;
    const urls = new Set<string>(["/media/vortex.webm", "/media/vortex.mp4", "/media/vortex-poster.jpg", "/brand/badge.png"]);
    products.forEach((p) => {
      if (p.imageUrl) urls.add(p.imageUrl);
      if (p.video) exts(p.video).forEach((u) => urls.add(u));
      if (p.videoUrl) urls.add(p.videoUrl);
    });
    let alive = true;
    Promise.all(
      [...urls].map(async (url) => {
        try {
          const r = await fetch(url, { method: "HEAD", cache: "no-store" });
          return { url, status: `${r.status} ${r.ok ? "OK" : "MISSING"} ${r.headers.get("content-type") ?? ""}` };
        } catch (e) {
          return { url, status: `ERROR ${(e as Error).message}` };
        }
      }),
    ).then((r) => alive && setChecks(r));
    return () => {
      alive = false;
    };
  }, [loading, products]);

  return (
    <main className="inner">
      <meta name="robots" content="noindex" />
      <header className="inner-head"><h1>Self-check</h1></header>
      <section className="co-box glass" style={{ display: "grid", gap: 6, fontSize: 14 }}>
        <p>Firebase connected in this browser: <b>{db ? "yes" : "NO (keys missing)"}</b></p>
        <p>Catalogue state: <b>{loading ? "still loading" : isDemo ? "database empty, showing starter products" : "products come from the database"}</b></p>
        <p>Products on screen: <b>{products.length}</b></p>
        <p>WebGL: <b>{webgl}</b></p>
      </section>
      <h2 className="inner-sub">Products</h2>
      <section style={{ display: "grid", gap: 6, fontSize: 13 }}>
        {products.map((p) => (
          <p key={p.id}><b>{p.title}</b> · image: {p.imageUrl || "NONE"} · video: {p.video || p.videoUrl || "NONE"}</p>
        ))}
      </section>
      <h2 className="inner-sub">Files</h2>
      <section style={{ display: "grid", gap: 6, fontSize: 13 }}>
        {checks.length === 0 ? <p>Checking…</p> : checks.map((c) => <p key={c.url}>{c.status.startsWith("200") ? "✅" : "❌"} {c.url} → {c.status}</p>)}
      </section>
    </main>
  );
}
