/** Small "new" counter. Renders nothing at zero. */
export default function CountBadge({ n, label = "new", className = "" }: { n: number; label?: string; className?: string }) {
  if (n <= 0) return null;
  return (
    <span className={`new-count ${className}`.trim()} aria-label={`${n} ${label}`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}
