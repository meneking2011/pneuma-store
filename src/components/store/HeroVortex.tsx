"use client";

import { fastImage } from "@/lib/imageUrl";
import Link from "next/link";
import Price from "./Price";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "./StoreProvider";
import { useCapabilities } from "./useCapabilities";
import AlphaVideo from "./AlphaVideo";

/**
 * Hero: the supplied vortex video fills the screen and products emerge from its eye,
 * rotating (the rotation is baked into each product video), growing and drifting left
 * toward the copy, then fading before they reach it.
 * the rotation speed never changes. Swiping or dragging moves through the products (forward or back). Name, price and a glass add button ride under each product.
 *
 * Order: products follow each other in a continuous stream. Every visible product appears exactly once per cycle, then the cycle repeats.
 *
 * Perf notes (2026-12-29):
 * - MAX_AT_ONCE is lower on mobile to reduce simultaneous WebGL + video decode.
 * - Vortex video sources attach only after a short delay and never on Data Saver / 2G.
 * - Parent LazyHero defers this whole component until after first paint.
 */

const K = 1.4; // must match AlphaVideo's REFLECT
const JOURNEY_SECONDS = 8; // one product's full journey across the screen
const MAX_AT_ONCE_DESKTOP = 3;
const MAX_AT_ONCE_MOBILE = 2; // fewer concurrent AlphaVideos on phones
const HOVER_SLOW = 0.2; // while the pointer is on a product it drifts slowly so the button is easy to press
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Journey of one product: p goes 0 (in the vortex) to 1 (gone), returns normalised stage coords. */
function journey(p: number, mobile: boolean) {
  const e = p * p * (3 - 2 * p) * 0.35 + p * 0.65; // eased but never stalls
  const swirl = (1 - p) * 0.06 * Math.sin(p * 9);
  const x = mobile ? 0.83 - e * 0.67 : 0.78 - e * 0.55;
  const y = mobile ? 0.5 + e * 0.2 + swirl : 0.28 + e * 0.24 + swirl;
  const scale = 0.12 + 0.88 * Math.pow(p, 0.85);
  const opacity = smooth(0, 0.07, p) * (1 - smooth(0.9, 0.99, p));
  // Name, price and button show for the front product while it is large, and hand over to the next one.
  const labelOpacity = smooth(0.46, 0.56, p) * (1 - smooth(0.9, 0.98, p));
  return { x, y, scale, opacity, labelOpacity };
}

export default function HeroVortex() {
  const { products, addToCart, openDrawer, loading } = useStore();
  const caps = useCapabilities();
  const stageRef = useRef<HTMLDivElement>(null);
  const vortexVideoRef = useRef<HTMLVideoElement>(null);
  const itemRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const hovering = useRef(false);
  const [seqs, setSeqs] = useState<number[]>([]);
  // The background video starts after the first paint, and not at all on Data Saver or very slow (2G) connections:
  // those visitors see the still picture, so the page opens fast.
  const [videoOk, setVideoOk] = useState(false);
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const slow = Boolean(c && (c.saveData || /^(slow-)?2g$/.test(c.effectiveType ?? "")));
    if (slow) return;
    // Slightly longer delay so LCP (poster + copy) can settle first.
    const t = window.setTimeout(() => setVideoOk(true), 450);
    return () => window.clearTimeout(t);
  }, []);

  const featured = useMemo(() => products.filter((product) => !product.hidden), [products]);
  const still = !caps.ready || caps.reduced || !caps.webgl;

  useEffect(() => {
    if (vortexVideoRef.current) vortexVideoRef.current.playbackRate = 0.9;
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || featured.length === 0) return;
    const n = featured.length;
    const stillLocal = caps.reduced || !caps.ready;
    const mobile = typeof window !== "undefined" && window.innerWidth < 760;
    const maxOnce = mobile ? MAX_AT_ONCE_MOBILE : MAX_AT_ONCE_DESKTOP;
    // COUNT products travel together, spaced evenly along the journey.
    const COUNT = stillLocal ? 1 : Math.min(maxOnce, n);
    const S = JOURNEY_SECONDS / COUNT; // seconds between two products entering
    const idx = (seq: number) => ((seq % n) + n) % n;
    // Start with the front product already two-thirds of the way, so the screen is never empty on load.
    let t = stillLocal ? 0.65 * JOURNEY_SECONDS : (COUNT - 1) * S + 0.01;
    let last = performance.now();
    let raf = 0;
    let lastX = 0;
    let downX = 0;
    let dragging = false;
    let moved = false;
    let coast = 0; // extra speed (seconds of journey per second) left over after a swipe; can be negative
    let lastMove = 0;
    let lastCur = Number.NaN;

    const place = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const isMobile = w < 760;
      const cur = Math.floor(t / S);
      for (let k = 0; k < COUNT; k++) {
        const seq = cur - k;
        const el = itemRefs.current.get(seq);
        const prod = featured[idx(seq)];
        if (!el || !prod) continue;
        const p = clamp((t - seq * S) / JOURNEY_SECONDS, 0, 1);
        const aspect = prod.videoAspect ?? 1;
        const baseH = isMobile ? Math.min(h * 0.34, w * 0.8) : Math.min(h * 0.52, w * 0.34);
        const pw = Math.min(baseH * aspect, w * (isMobile ? 0.7 : 0.34));
        const j = journey(p, isMobile);
        el.style.width = `${pw}px`;
        el.style.transform = `translate3d(${j.x * w - pw / 2}px, ${j.y * h - pw / aspect / 2}px, 0) scale(${j.scale})`;
        el.style.opacity = String(j.opacity);
        el.style.zIndex = String(Math.round(j.scale * 100));
        el.style.pointerEvents = j.labelOpacity > 0.5 ? "auto" : "none";
        el.style.setProperty("--label", String(j.labelOpacity));
        // Text and buttons keep part of their size while the product is small (square-root compensation), so they stay readable.
        el.style.setProperty("--label-scale", String(1 / Math.sqrt(Math.max(0.12, j.scale))));
      }
    };

    const update = () => {
      const cur = Math.floor(t / S);
      if (cur !== lastCur) {
        lastCur = cur;
        setSeqs(Array.from({ length: COUNT }, (_, k) => cur - (COUNT - 1 - k))); // oldest first
      }
      place();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!dragging) {
        coast *= Math.pow(0.04, dt); // a swipe's momentum fades out in about a second
        if (Math.abs(coast) < 0.02) coast = 0;
        const slow = hovering.current && coast === 0 ? HOVER_SLOW : 1;
        t += dt * (slow + coast);
      }
      update();
      // Pause RAF when tab is hidden to save CPU/battery.
      if (!document.hidden) raf = requestAnimationFrame(tick);
    };

    update();
    if (!stillLocal) raf = requestAnimationFrame(tick);

    // Swipe or drag the vortex: left/forward brings the next products in, right/back goes back to the earlier ones.
    // The products follow your finger, and keep gliding a little after you let go.
    const SWIPE_SECONDS_PER_WIDTH = 1.6 * JOURNEY_SECONDS;
    const down = (e: PointerEvent) => {
      dragging = true;
      moved = false;
      downX = lastX = e.clientX;
      lastMove = performance.now();
      coast = 0;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (Math.abs(e.clientX - downX) > 6) moved = true;
      const dtSec = Math.max(0.008, (performance.now() - lastMove) / 1000);
      lastMove = performance.now();
      const dT = (-dx / Math.max(1, stage.clientWidth)) * SWIPE_SECONDS_PER_WIDTH;
      t += dT;
      coast = clamp(dT / dtSec - 1, -6, 6) * 0.6; // release speed, relative to normal drift
      update();
    };
    const up = () => {
      dragging = false;
      if (performance.now() - lastMove > 90) coast = 0; // finger rested before lifting: no fling
    };
    const wheel = (e: WheelEvent) => {
      // Trackpad or mouse sideways scroll does the same as a swipe.
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      t += (e.deltaX / Math.max(1, stage.clientWidth)) * SWIPE_SECONDS_PER_WIDTH;
      update();
    };
    const swallowClick = (e: MouseEvent) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    const onResize = () => place();
    const onVis = () => {
      if (!document.hidden && !stillLocal && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    stage.addEventListener("pointerdown", down);
    stage.addEventListener("wheel", wheel, { passive: true });
    stage.addEventListener("click", swallowClick, true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointerdown", down);
      stage.removeEventListener("wheel", wheel);
      stage.removeEventListener("click", swallowClick, true);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [featured, caps.ready, caps.reduced]);

  return (
    <section className="hero-v" aria-label="Pneuma">
      <video
        ref={vortexVideoRef}
        className="hero-v-bg"
        autoPlay
        muted
        loop
        playsInline
        preload="none"
        poster="/media/vortex-poster.jpg"
        aria-hidden="true"
      >
        {videoOk ? <source src="/media/vortex.webm" type="video/webm" /> : null}
        {videoOk ? <source src="/media/vortex.mp4" type="video/mp4" /> : null}
      </video>
      <div className="hero-v-shade" aria-hidden="true" />

      <div ref={stageRef} className="hero-v-stage">
        {seqs.map((seq) => {
          const idx = ((seq % featured.length) + featured.length) % featured.length;
          const prod = featured[idx];
          if (!prod) return null;
          return (
            <div
              key={`${seq}-${prod.id}`}
              className="hero-v-item"
              ref={(el) => {
                if (el) itemRefs.current.set(seq, el);
                else itemRefs.current.delete(seq);
              }}
              style={{ opacity: 0 }}
              onPointerEnter={() => (hovering.current = true)}
              onPointerLeave={() => (hovering.current = false)}
            >
              {prod.video || prod.videoUrl ? (
                <AlphaVideo
                  src={prod.video ?? ""}
                  url={prod.videoUrl}
                  mode={prod.videoMode}
                  poster={prod.imageUrl}
                  aspect={prod.videoAspect ?? 1}
                  startAt={idx / Math.max(1, featured.length)}
                  still={still}
                />
              ) : (
                <div className="alpha-video hero-v-still" style={{ aspectRatio: `${prod.videoAspect ?? 1} / 1.4` }}>
                  {prod.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img className="av-poster hero-v-sway" src={fastImage(prod.imageUrl, 720)} alt="" decoding="async" fetchPriority={seq === seqs[0] ? "high" : "auto"} style={{ height: `${100 / K}%` }} />
                  ) : null}
                </div>
              )}
              <div className="hero-v-label" style={{ top: `${100 / K - 4}%` }}>
                <Link href={`/product/${prod.slug}`} className="hero-v-name">
                  {prod.title}
                </Link>
                <Price product={prod} />
                <button
                  type="button"
                  className="btn-glass hero-add"
                  onClick={() => {
                    addToCart(prod.id, prod.variants[0] ?? "", 1);
                    openDrawer();
                  }}
                >
                  Add to cart
                </button>
              </div>
            </div>
          );
        })}
        {loading ? <span className="sr-only">Loading products</span> : null}
      </div>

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
