"use client";

import Link from "next/link";
import { useRef, type PointerEvent } from "react";
import { useStore } from "./StoreProvider";
import ProductArt from "./ProductArt";
import BookmarkButton from "./BookmarkButton";
import { useCurrency } from "../../lib/currency/store";
import { categoryName, type Product } from "../../lib/catalog/types";

/** A glass card that tilts toward the pointer (or finger) and floats its artwork above the surface. */
export default function ProductCard({ product }: { product: Product }) {
  const { addToCart, openDrawer, categories } = useStore();
  const { format: formatMoney } = useCurrency();
  const ref = useRef<HTMLElement>(null);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty("--rx", String(py));
    el.style.setProperty("--ry", String(px));
    el.style.setProperty("--gx", String(px + 0.5));
    el.style.setProperty("--gy", String(py + 0.5));
  };
  const reset = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0");
    el.style.setProperty("--ry", "0");
  };

  return (
    <article ref={ref} className="tc" onPointerMove={onMove} onPointerLeave={reset} onPointerCancel={reset}>
      <div className="tc-bg" aria-hidden="true" />
      <Link href={`/product/${product.slug}`} className="tc-hit" aria-label={`${product.title}, view product`} />
      <span className={`tc-badge tc-${product.collection}`}>{categoryName(categories, product.collection)}</span>
      <BookmarkButton productId={product.id} className="tc-bm" />
      <div className="tc-art">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageUrl} alt="" loading="lazy" decoding="async" />
        ) : (
          <ProductArt accent={product.accent} />
        )}
      </div>
      <div className="tc-body">
        <h3>{product.title}</h3>
        <p>{product.tagline}</p>
        <div className="tc-foot">
          <b>{formatMoney(product.price)}</b>
          <button
            type="button"
            className="tc-add"
            aria-label={`Add ${product.title} to bag`}
            onClick={() => {
              addToCart(product.id, product.variants[0] ?? "", 1);
              openDrawer();
            }}
          >
            +
          </button>
        </div>
      </div>
    </article>
  );
}
