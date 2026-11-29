/**
 * Shared scroll-dive state.
 * Written by DiveStage (DOM scroll) and read every frame by ExplodedScene (WebGL),
 * so scroll never triggers a React re-render.
 */
export const dive = {
  /** Raw scroll progress through the dive section, 0 to 1. */
  progress: 0,
  /** Damped "layers peeled apart" amount, 0 to 1. */
  open: 0,
  /** Damped "camera inside the product" amount, 0 to 1. */
  inside: 0,
};

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
