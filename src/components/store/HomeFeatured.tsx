"use client";

import Link from "next/link";
import { useStore } from "./StoreProvider";
import ProductCard from "./ProductCard";

/** Tilting glass cards for the first few products. */
export default function HomeFeatured() {
  const { products, loading } = useStore();
  if (loading || products.length === 0) return null;
  return (
    <section className="home-feat" aria-label="Featured products">
      <header className="inner-head">
        <p className="eyebrow">THE COLLECTION</p>
        <h2>Find your <span>reset</span></h2>
      </header>
      <div className="grid-products">
        {products.slice(0, 4).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
      <p className="home-feat-more"><Link href="/shop" className="btn-glass">See everything →</Link></p>
    </section>
  );
}
