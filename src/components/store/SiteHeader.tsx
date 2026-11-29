"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";

export default function SiteHeader() {
  const { count, openDrawer } = useStore();
  return (
    <header className="nav glass site-nav">
      <Link href="/" className="brand" aria-label="Pneuma home">
        <span className="brand-mark" aria-hidden="true">✳</span>
        PNEUMA
      </Link>
      <nav aria-label="Main">
        <Link href="/shop">Shop</Link>
        <Link href="/collections/sleep-recovery" className="nav-extra">Sleep &amp; Recovery</Link>
        <Link href="/collections/solar" className="nav-extra">Solar &amp; Power</Link>
      </nav>
      <button type="button" className="bag" onClick={openDrawer} aria-label={`Open bag, ${count} items`}>
        Bag <span className="bag-count">{count}</span>
      </button>
    </header>
  );
}
