"use client";

import { useEffect, useState } from "react";

export type Capabilities = { ready: boolean; webgl: boolean; reduced: boolean; mobile: boolean };

/** Client-only device checks. `ready` is false until the first effect so nothing heavy mounts during SSR. */
export function useCapabilities(): Capabilities {
  const [caps, setCaps] = useState<Capabilities>({ ready: false, webgl: false, reduced: false, mobile: false });

  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 760px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let webgl = false;
    try {
      const probe = document.createElement("canvas");
      const context = probe.getContext("webgl2") || probe.getContext("webgl");
      webgl = Boolean(context);
      context?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl = false;
    }
    const update = () => setCaps({ ready: true, webgl, reduced: reducedMotion.matches, mobile: narrow.matches });
    update();
    narrow.addEventListener("change", update);
    reducedMotion.addEventListener("change", update);
    return () => {
      narrow.removeEventListener("change", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, []);

  return caps;
}
