"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { dive, smoothstep } from "./diveState";
import {
  subscribeToPublishedReviews,
  subscribeToSiteHome,
  type Review,
  type SiteHome,
} from "../../lib/firebase/siteContent";
import "./dive.css";

// Three.js only loads when the section is near the viewport.
const ExplodedScene = dynamic(() => import("./ExplodedScene"), { ssr: false });

type Chapter = { id: string; kicker: string; title: string; body: string; range: [number, number] };

const CHAPTERS: Chapter[] = [
  {
    id: "outside",
    kicker: "01 / OUTSIDE",
    title: "Start with how it feels.",
    body: "Soft to the touch and calm to look at. Recovery should feel like rest, not equipment.",
    range: [0, 0.24],
  },
  {
    id: "product",
    kicker: "02 / INSIDE THE PRODUCT",
    title: "Every layer has a job.",
    body: "Keep scrolling to peel it open. Comfort on top, support in the middle, cooling at the core, stability underneath.",
    range: [0.22, 0.5],
  },
  {
    id: "benefit",
    kicker: "03 / INSIDE THE BENEFIT",
    title: "Relief you can feel by morning.",
    body: "Targeted support for back and neck recovery, designed for relief, comfort, and better rest.",
    range: [0.48, 0.76],
  },
  {
    id: "reviews",
    kicker: "04 / INSIDE THE REVIEWS",
    title: "Heard from the people who sleep on it.",
    body: "",
    range: [0.74, 1],
  },
];

const DEFAULT_LABELS = ["Comfort cover", "Support foam", "Cooling core", "Stable base"];
const LAYER_COLORS = ["#8B5CF6", "#2563EB", "#22D3EE", "#FDBA74"];

function chapterOpacity(p: number, [a, b]: [number, number], first: boolean, last: boolean): number {
  const fade = 0.04;
  const fadeIn = first ? 1 : smoothstep(a, a + fade, p);
  const fadeOut = last ? 1 : 1 - smoothstep(b - fade, b, p);
  return Math.min(fadeIn, fadeOut);
}

function Fallback({ poster }: { poster?: string }) {
  if (poster) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="dive-poster" src={poster} alt="Pneuma product with its inner layers shown" loading="lazy" />;
  }
  return (
    <div className="dive-orb" aria-hidden="true">
      <div className="ring ring-one" />
      <div className="ring ring-two" />
      <div className="core">
        <div />
      </div>
    </div>
  );
}

function ReviewCards({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <p className="dive-empty">
        Real customer stories will appear here once they are published. No sample reviews are shown.
      </p>
    );
  }
  return (
    <div className="dive-reviews">
      {reviews.slice(0, 3).map((r) => {
        const stars = Math.max(1, Math.min(5, Math.round(Number(r.rating) || 0)));
        return (
          <figure key={r.id} className="review">
            <span className="review-stars" aria-label={`${stars} out of 5`}>
              {"★".repeat(stars)}
            </span>
            <blockquote>{r.body}</blockquote>
            <figcaption>{r.name}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

export default function DiveStage() {
  const sectionRef = useRef<HTMLElement>(null);
  const chapterRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tagsRef = useRef<HTMLUListElement>(null);
  const farRef = useRef<HTMLDivElement>(null);
  const midRef = useRef<HTMLDivElement>(null);
  const nearRef = useRef<HTMLDivElement>(null);

  const [reduced, setReduced] = useState(false);
  const [webgl, setWebgl] = useState(false);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [home, setHome] = useState<SiteHome | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);

  // Capability checks and live Firestore content.
  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      const probe = document.createElement("canvas");
      setWebgl(Boolean(probe.getContext("webgl2") || probe.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
    const stopHome = subscribeToSiteHome(setHome);
    const stopReviews = subscribeToPublishedReviews(setReviews);
    return () => {
      stopHome?.();
      stopReviews?.();
    };
  }, []);

  // Lazy-load the 3D scene when near, and only render frames while visible.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "100% 0px" },
    );
    const activeObserver = new IntersectionObserver(([entry]) => setActive(entry.isIntersecting));
    nearObserver.observe(el);
    activeObserver.observe(el);
    return () => {
      nearObserver.disconnect();
      activeObserver.disconnect();
    };
  }, []);

  // Scroll driver: writes progress for WebGL and moves DOM layers directly (no re-render).
  useEffect(() => {
    if (reduced) return;
    const el = sectionRef.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger);

    const apply = (p: number) => {
      dive.progress = p;

      let strongest = 0;
      let strongestOpacity = -1;
      CHAPTERS.forEach((chapter, i) => {
        const node = chapterRefs.current[i];
        if (!node) return;
        const o = chapterOpacity(p, chapter.range, i === 0, i === CHAPTERS.length - 1);
        node.style.opacity = String(o);
        node.style.transform = `translate3d(0, ${(1 - o) * 28}px, 0)`;
        node.style.pointerEvents = o > 0.5 ? "auto" : "none";
        if (o > strongestOpacity) {
          strongestOpacity = o;
          strongest = i;
        }
      });
      railRefs.current.forEach((dot, i) => dot?.classList.toggle("on", i === strongest));

      if (tagsRef.current) {
        tagsRef.current.style.opacity = String(Math.min(smoothstep(0.2, 0.3, p), 1 - smoothstep(0.46, 0.54, p)));
      }
      // Parallax: far moves least, near moves most.
      if (farRef.current) farRef.current.style.transform = `translate3d(0, ${p * -6}vh, 0)`;
      if (midRef.current) midRef.current.style.transform = `translate3d(0, ${p * -14}vh, 0)`;
      if (nearRef.current) nearRef.current.style.transform = `translate3d(0, ${p * -30}vh, 0)`;
    };

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => apply(self.progress),
      onRefresh: (self) => apply(self.progress),
    });
    apply(trigger.progress);

    return () => trigger.kill();
  }, [reduced]);

  const showScene = webgl && !reduced && near;
  const labels = home?.layerLabels && home.layerLabels.length === 4 ? home.layerLabels : DEFAULT_LABELS;

  return (
    <section ref={sectionRef} className={`dive${reduced ? " is-static" : ""}`} aria-label="Dive inside a Pneuma product">
      <div className="dive-sticky">
        <div ref={farRef} className="dive-layer dive-far" aria-hidden="true" />
        <div ref={midRef} className="dive-layer dive-mid" aria-hidden="true" />

        <div className="dive-stage">
          {showScene ? <ExplodedScene active={active} /> : <Fallback poster={home?.heroPosterUrl} />}
        </div>

        <div ref={nearRef} className="dive-layer dive-near" aria-hidden="true">
          <i />
          <i />
        </div>

        <ul ref={tagsRef} className="layer-tags" aria-label="Product layers">
          {labels.map((label, i) => (
            <li key={label + i}>
              <span style={{ background: LAYER_COLORS[i] }} />
              {label}
            </li>
          ))}
        </ul>

        {CHAPTERS.map((chapter, i) => (
          <div
            key={chapter.id}
            ref={(node) => {
              chapterRefs.current[i] = node;
            }}
            className={`chapter glass${i === 0 ? " chapter-first" : ""}${chapter.id === "reviews" ? " chapter-wide" : ""}`}
          >
            <p className="eyebrow">{chapter.kicker}</p>
            <h2>{chapter.title}</h2>
            {chapter.id === "reviews" ? <ReviewCards reviews={reviews} /> : <p className="chapter-body">{chapter.body}</p>}
          </div>
        ))}

        <div className="rail" aria-hidden="true">
          {CHAPTERS.map((chapter, i) => (
            <span
              key={chapter.id}
              ref={(node) => {
                railRefs.current[i] = node;
              }}
              className={i === 0 ? "on" : ""}
            />
          ))}
        </div>

        <p className="dive-note">Illustrative model. Real product models load from the live catalogue.</p>
      </div>
    </section>
  );
}
