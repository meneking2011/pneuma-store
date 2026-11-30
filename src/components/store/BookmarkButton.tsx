"use client";

import { useCustomer } from "./CustomerProvider";

/** A heart that saves a product to the shopper's bookmarks. */
export default function BookmarkButton({ productId, className }: { productId: string; className?: string }) {
  const { bookmarks, toggleBookmark } = useCustomer();
  const on = bookmarks.has(productId);
  return (
    <button
      type="button"
      className={`bm${on ? " on" : ""}${className ? ` ${className}` : ""}`}
      aria-pressed={on}
      aria-label={on ? "Remove from bookmarks" : "Save to bookmarks"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleBookmark(productId);
      }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 2.8 5 6.2 5c2 0 3.2 1 3.8 2 .6-1 1.8-2 3.8-2 3.4 0 5.2 3.600 3.800 6.800C19.500 16.400 12 21 12 21z" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
