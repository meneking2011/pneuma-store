"use client";

import dynamic from "next/dynamic";

/** The scroll-dive pulls in GSAP + 3D code. Loading it after first paint keeps the hero fast. */
const DiveStage = dynamic(() => import("./DiveStage"), {
  ssr: false,
  loading: () => <div style={{ minHeight: "100svh" }} aria-hidden="true" />,
});

export default function LazyDive() {
  return <DiveStage />;
}
