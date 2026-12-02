/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

/**
 * Pneumora brand lockup: round logo badge + name + small "STORE" line.
 * `height` is the badge size in px. `sub` is the small line (null hides it).
 */
export default function Brand({ height = 44, href = "/", sub = "STORE" }: { height?: number; href?: string | null; sub?: string | null }) {
  const body = (
    <>
      <img className="brand-badge" src="/brand/badge.png" alt="" width={height} height={height} style={{ width: height, height }} />
      <span className="brand-text">
        <span className="brand-name">PNEUMORA</span>
        {sub ? <span className="brand-sub">{sub}</span> : null}
      </span>
    </>
  );
  return href ? (
    <Link href={href} className="brand brand-logo" aria-label="Pneumora home">{body}</Link>
  ) : (
    <span className="brand brand-logo">{body}</span>
  );
}
