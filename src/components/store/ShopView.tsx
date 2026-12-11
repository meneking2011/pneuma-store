"use client";

import Link from "next/link";
import Price from "./Price";
import { startTransition, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { useStore } from "./StoreProvider";
import ProductArt from "./ProductArt";
import ProductCard from "./ProductCard";
import StoreImage from "./StoreImage";
import { useCurrency } from "../../lib/currency/store";
import { categoryName, type CollectionKey, type Product } from "../../lib/catalog/types";

type Sort = "featured" | "low" | "high";

/** Perspective carousel: the selected card is large and lit, the rest recede behind it. */
function Showcase({ items }: { items: Product[] }) {
  const { addToCart, openDrawer, categories } = useStore();
  const { format: formatMoney } = useCurrency();
  const [sel, setSel] = useState(0);
  const startX = useRef<number | null>(null);

  useEffect(() => {
    queueMicrotask(() => setSel(0));
  }, [items.length]);

  if (items.length === 0) return null;
  const index = Math.min(sel, items.length - 1);
  const current = items[index];

  const down = (e: PointerEvent) => {
    startX.current = e.clientX;
  };
  const up = (e: PointerEvent) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (dx < -45) setSel(Math.min(items.length - 1, index + 1));
    if (dx > 45) setSel(Math.max(0, index - 1));
  };

  return (
    <section className="sc" aria-label="Featured products">
      <div className="sc-stage" onPointerDown={down} onPointerUp={up} onPointerCancel={() => (startX.current = null)}>
        {items.map((p, i) => {
          const off = i - index;
          const style = { "--off": off, "--abs": Math.abs(off) } as CSSProperties;
          return (
            <button
              key={p.id}
              type="button"
              className="sc-card"
              data-active={off === 0}
              data-hidden={Math.abs(off) > 3}
              style={style}
              onClick={() => setSel(i)}
              aria-label={`${p.title}${off === 0 ? " (selected)" : ""}`}
              tabIndex={Math.abs(off) > 3 ? -1 : 0}
            >
              <span className={`tc-badge tc-${p.collection}`}>{categoryName(categories, p.collection)}</span>
              {p.imageUrl ? (
                <span className="sc-media">
                  <StoreImage className="sc-art" src={p.imageUrl} alt="" sizes="(max-width: 760px) 180px, 240px" preload={i === 0} />
                </span>
              ) : (
                <ProductArt accent={p.accent} className="sc-art" />
              )}
              <span className="sc-text">
                <strong>{p.title}</strong>
                <small>{p.tagline}</small>
                <Price product={p} />
              </span>
              {off === 0 ? <span className="sc-selected">SELECTED</span> : null}
            </button>
          );
        })}
      </div>

      <aside className="sc-panel glass">
        <p className="eyebrow">SELECTED</p>
        <h3>{current.title}</h3>
        <ul>
          {current.benefits.slice(0, 2).map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
        <button
          type="button"
          className="btn-glass btn-wide btn-strong"
          onClick={() => {
            addToCart(current.id, current.variants[0] ?? "", 1);
            openDrawer();
          }}
        >
          Add to cart — {formatMoney(current.price)}
        </button>
        <Link href={`/product/${current.slug}`} className="sc-link">View details →</Link>
      </aside>

      <div className="sc-dots" aria-hidden="true">
        {items.map((p, i) => (
          <span key={p.id} className={i === index ? "on" : ""} />
        ))}
      </div>
    </section>
  );
}

export default function ShopView({ forced }: { forced?: CollectionKey }) {
  const { products, loading, categories } = useStore();
  const [collection, setCollection] = useState<CollectionKey | "all">(forced ?? "all");
  const [sort, setSort] = useState<Sort>("featured");

  const items = useMemo(() => {
    const list = products.filter((p) => collection === "all" || p.collection === collection);
    if (sort === "low") return [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [products, collection, sort]);

  return (
    <main className="inner">
      <header className="inner-head">
        <p className="eyebrow">{forced ? categoryName(categories, forced) : "Shop"}</p>
        <h1>{forced ? categoryName(categories, forced) : <>Reimagine <span>your comfort</span></>}</h1>
        <p className="lead">
          {items.length} {items.length === 1 ? "product" : "products"}
        </p>
      </header>

      <div className="filters glass">
        <div className="chips" role="group" aria-label="Collection">
          <button type="button" aria-pressed={collection === "all"} onClick={() => startTransition(() => setCollection("all"))}>All</button>
          {categories.map((c) => (
            <button type="button" key={c.slug} aria-pressed={collection === c.slug} onClick={() => startTransition(() => setCollection(c.slug))}>{c.name}</button>
          ))}
        </div>
        <label className="sort">
          <span>Sort</span>
          <select value={sort} onChange={(e) => startTransition(() => setSort(e.target.value as Sort))}>
            <option value="featured">Featured</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </label>
      </div>

      {loading ? (
        <p className="inner-note">Loading the collection…</p>
      ) : items.length === 0 ? (
        <div className="empty glass">
          <h3>Nothing here yet</h3>
          <p>No products match these filters.</p>
        </div>
      ) : (
        <>
          <Showcase items={items} />
          <h2 className="inner-sub">All products</h2>
          <div className="grid-products">
            {items.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}
