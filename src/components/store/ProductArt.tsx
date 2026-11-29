import { useId } from "react";

/** Generic glowing placeholder for a product that has no image or clip yet. */
export default function ProductArt({ accent, className }: { accent: string; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <svg className={className} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id={`w${uid}`}>
          <stop offset="0" stopColor={accent} stopOpacity=".55" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`g${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={accent} />
          <stop offset="1" stopColor="#0b1535" />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="90" fill={`url(#w${uid})`} />
      <rect x="56" y="48" width="88" height="104" rx="26" fill={`url(#g${uid})`} stroke="#9ae9ff" strokeOpacity=".5" />
      <path d="M72 78q28-16 56 0" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
