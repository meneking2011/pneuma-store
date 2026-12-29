"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Poster-first hero shell. The full cinematic HeroVortex (videos + RAF + AlphaVideo)
 * mounts only after a short delay / idle so FCP/LCP stay fast.
 * Visual language stays identical once the real hero takes over.
 */
const HeroVortex = dynamic(() => import("./HeroVortex"), {
  ssr: false,
  loading: () => null,
});

function HeroShell() {
  return (
    <section className="hero-v" aria-label="Pneuma">
      {/* Static poster only — no video sources yet */}
      <div
        className="hero-v-bg"
        style={{
          backgroundImage: "url(/media/vortex-poster.jpg)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        aria-hidden="true"
      />
      <div className="hero-v-shade" aria-hidden="true" />
      <div className="hero-v-copy">
        <h1>
          Reimagine
          <br />
          Your Comfort
        </h1>
        <p>Premium solutions for better sleep, stronger posture and a healthier you.</p>
        <Link href="/shop" className="btn-glass btn-strong">
          Explore Collection <span aria-hidden="true">→</span>
        </Link>
        <ul className="hero-v-trust">
          <li>Premium Quality</li>
          <li>Fast Delivery</li>
          <li>Secure Checkout</li>
        </ul>
      </div>
    </section>
  );
}

export default function LazyHero() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setReady(true);
    };

    // Slightly longer than backdrop so the copy paints first.
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 900 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const t = window.setTimeout(start, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, []);

  if (!ready) return <HeroShell />;
  return <HeroVortex />;
}
