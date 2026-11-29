"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";

export default function SiteHeader() {
  const { count, openDrawer, categories } = useStore();
  return (
    <header className="nav glass site-nav">
      <Link href="/" className="brand" aria-label="Pneuma home">
        <span className="brand-mark" aria-hidden="true">✳</span>
        PNEUMA
      </Link>
      <nav aria-label="Main">
        <Link href="/shop">Shop</Link>
        {categories.slice(0, 3).map((c) => (
          <Link key={c.slug} href={`/collections/${c.slug}`} className="nav-extra">{c.name}</Link>
        ))}
      </nav>
      <button type="button" className="bag" onClick={openDrawer} aria-label={`Open bag, ${count} items`}>
        Bag <span className="bag-count">{count}</span>
      </button>
    </header>
  );
}
