/* eslint-disable @next/next/no-img-element */
import Link from "next/link";

/** The Pneumora logo: the swoosh "P" mark with the wordmark beside it. Files live in /public/brand. */
export default function Brand({ height = 34, wordmark = true, href = "/" }: { height?: number; wordmark?: boolean; href?: string | null }) {
  const body = (
    <>
      <img className="brand-mark-img" src="/brand/mark.png" alt="" height={height} style={{ height }} />
      {wordmark ? <img className="brand-word-img" src="/brand/wordmark.png" alt="Pneumora" style={{ height: Math.round(height * 0.5) }} /> : <span className="sr-only">Pneumora</span>}
    </>
  );
  return href ? (
    <Link href={href} className="brand brand-logo" aria-label="Pneumora home">{body}</Link>
  ) : (
    <span className="brand brand-logo">{body}</span>
  );
}
