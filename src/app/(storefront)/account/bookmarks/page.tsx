"use client";

import Link from "next/link";
import { useCustomer } from "@/components/store/CustomerProvider";
import { useStore } from "@/components/store/StoreProvider";
import ProductCard from "@/components/store/ProductCard";

export default function BookmarksPage() {
  const { bookmarks } = useCustomer();
  const { products } = useStore();
  const saved = products.filter((p) => bookmarks.has(p.id));

  if (saved.length === 0) {
    return (
      <div className="empty glass">
        <h3>No bookmarks yet</h3>
        <p>Tap the heart on any product to save it here.</p>
        <Link href="/shop" className="btn-glass">Browse the shop</Link>
      </div>
    );
  }
  return (
    <div className="grid-products">
      {saved.map((p) => <ProductCard key={p.id} product={p} />)}
    </div>
  );
}
