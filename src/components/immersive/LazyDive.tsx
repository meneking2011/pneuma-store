"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

/** The scroll-dive pulls in GSAP + 3D code only as the reserved section approaches the viewport. */
const DiveStage = dynamic(() => import("./DiveStage"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "100svh" }} aria-hidden="true" />,
});

export default function LazyDive() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || ready) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [ready]);

  return (
    <div ref={sectionRef}>
      {ready ? <DiveStage /> : <div style={{ minHeight: "100svh" }} aria-hidden="true" />}
    </div>
  );
}
