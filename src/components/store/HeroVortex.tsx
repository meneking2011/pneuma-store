"use client";

import Link from "next/link";
import Price from "./Price";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "./StoreProvider";
import { useCapabilities } from "./useCapabilities";
import AlphaVideo from "./AlphaVideo";
import { hasHeroMedia } from "../../lib/catalog/types";
import { IMPORTED_FEATURED_PRODUCTS } from "../../lib/catalog/demo";

/**
 * Hero: the supplied vortex video fills the screen and products emerge from its eye,
 * rotating (the rotation is baked into each product video), growing and drifting left
 * toward the copy, then fading before they reach it. Swiping left speeds the drift up;
 * the rotation speed never changes. Name, price and a glass add button ride under each product.
 */

const K = 1.4; // must match AlphaVideo's REFLECT
const LOOP_SECONDS = 23; // one product's full journey
const VORTEX_BATCH_SIZE = 3;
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
  const opacity = smooth(0, 0.12, p) * (1 - smooth(0.82, 0.98, p));
  const labelOpacity = smooth(0.55, 0.6, p) * (1 - smooth(0.68, 0.73, p));
  return { x, y, scale, opacity, labelOpacity };
}

export default function HeroVortex() {
  const { products, addToCart, openDrawer, loading } = useStore();
  const caps = useCapabilities();
  const stageRef = useRef<HTMLDivElement>(null);
  const vortexVideoRef = useRef<HTMLVideoElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const boost = useRef(0);
  const hovering = useRef(false);

  const featuredPool = useMemo(() => {
    const eligible = products.filter((product) => !product.hidden && hasHeroMedia(product));
    const eligibleById = new Map(eligible.map((product) => [product.id, product]));
    const imported = IMPORTED_FEATURED_PRODUCTS.flatMap((product) => {
      const current = eligibleById.get(product.id);
      return current ? [current] : [];
    });
    return imported.length > 0 ? imported : eligible.slice(0, 4);
  }, [products]);
  const [featuredSet, setFeaturedSet] = useState(0);
  const featured = useMemo(() => {
    const start = featuredSet * VORTEX_BATCH_SIZE;
    return featuredPool.slice(start, start + VORTEX_BATCH_SIZE);
  }, [featuredPool, featuredSet]);
  const still = !caps.ready || caps.reduced || !caps.webgl;

  useEffect(() => {
    if (vortexVideoRef.current) vortexVideoRef.current.playbackRate = 0.9;
  }, []);

  useEffect(() => {
    const setCount = Math.ceil(featuredPool.length / VORTEX_BATCH_SIZE);
    if (!caps.ready || caps.reduced || setCount <= 1) return;
    const timer = window.setInterval(() => setFeaturedSet((current) => (current + 1) % setCount), LOOP_SECONDS * 1000);
    return () => window.clearInterval(timer);
  }, [featuredPool.length, caps.ready, caps.reduced]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || featured.length === 0) return;
    const n = featured.length;
    let phase = 0;
    let last = performance.now();
    let raf = 0;
    let startX = 0;
    let lastX = 0;
    let dragging = false;

    const place = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const mobile = w < 760;
      const baseH = mobile ? Math.min(h * 0.34, w * 0.8) : Math.min(h * 0.52, w * 0.34);
      featured.forEach((prod, i) => {
        const el = itemRefs.current[i];
        if (!el) return;
        const aspect = prod.videoAspect ?? 1;
        const pw = Math.min(baseH * aspect, w * (mobile ? 0.7 : 0.34));
        const p = (((phase + i / n) % 1) + 1) % 1;
        const j = journey(p, mobile);
        const s = j.scale;
        el.style.width = `${pw}px`;
        el.style.transform = `translate3d(${j.x * w - pw / 2}px, ${j.y * h - pw / aspect / 2}px, 0) scale(${s})`;
        el.style.opacity = String(j.opacity);
        el.style.zIndex = String(Math.round(s * 100));
        el.style.pointerEvents = j.labelOpacity > 0.5 ? "auto" : "none";
        el.style.setProperty("--label", String(j.labelOpacity));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      boost.current *= Math.pow(0.12, dt); // swipe boost fades out
      const slow = hovering.current ? 0.12 : 1;
      phase = (phase + (dt / LOOP_SECONDS) * (1 + boost.current) * slow) % 1;
      place();
      raf = requestAnimationFrame(tick);
    };

    if (caps.reduced || !caps.ready) {
      phase = 0.12; // a calm, still composition
      place();
    } else {
      raf = requestAnimationFrame(tick);
    }

    const down = (e: PointerEvent) => {
      dragging = true;
      startX = lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      if (dx < 0) boost.current = Math.min(9, boost.current + -dx * 0.05);
    };
    const up = () => {
      dragging = false;
      void startX;
    };
    const onResize = () => place();
    stage.addEventListener("pointerdown", down);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener("pointerdown", down);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      window.removeEventListener("resize", onResize);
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
        preload="metadata"
        poster="/media/vortex-poster.jpg"
        aria-hidden="true"
      >
        <source src="/media/vortex.mp4" type="video/mp4" />
        <source src="/media/vortex.webm" type="video/webm" />
      </video>
      <div className="hero-v-shade" aria-hidden="true" />

      <div
        ref={stageRef}
        className="hero-v-stage"
        onPointerEnter={() => (hovering.current = true)}
        onPointerLeave={() => (hovering.current = false)}
      >
        {featured.map((prod, i) => (
          <div
            key={prod.id}
            className="hero-v-item"
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            style={{ opacity: 0 }}
          >
            {prod.video || prod.videoUrl ? (
              <AlphaVideo
                src={prod.video ?? ""}
                url={prod.videoUrl}
                mode={prod.videoMode}
                poster={prod.imageUrl}
                aspect={prod.videoAspect ?? 1}
                startAt={i / Math.max(1, featured.length)}
                still={still}
              />
            ) : (
              <div className="alpha-video hero-v-still" style={{ aspectRatio: `${prod.videoAspect ?? 1} / 1.4` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="av-poster hero-v-sway" src={prod.imageUrl} alt="" style={{ height: `${100 / K}%` }} />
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
        ))}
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
