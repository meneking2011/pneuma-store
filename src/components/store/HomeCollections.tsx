"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";

/** One glass panel per category (categories come from the Control Center). */
export default function HomeCollections() {
  const { categories } = useStore();
  return (
    <section className="home-cols" aria-label="Collections">
      {categories.slice(0, 4).map((c) => (
        <Link key={c.slug} href={`/collections/${c.slug}`} className="home-col glass">
          <p className="eyebrow">COLLECTION</p>
          <h2>{c.name}</h2>
          <b>Shop {c.name} →</b>
        </Link>
      ))}
    </section>
  );
}
