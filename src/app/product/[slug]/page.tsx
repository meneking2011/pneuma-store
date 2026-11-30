"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { useCapabilities } from "@/components/store/useCapabilities";
import AlphaVideo from "@/components/store/AlphaVideo";
import ProductArt from "@/components/store/ProductArt";
import BookmarkButton from "@/components/store/BookmarkButton";
import { useCurrency } from "@/lib/currency/store";
import { categoryName } from "@/lib/catalog/types";

export default function ProductPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const router = useRouter();
  const { products, loading, addToCart, openDrawer, categories } = useStore();
  const { format: formatMoney } = useCurrency();
  const caps = useCapabilities();
  const product = products.find((p) => p.slug === slug);

  const [variant, setVariant] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  if (loading) {
    return (
      <main className="inner">
        <p className="inner-note">Loading…</p>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="inner">
        <div className="empty glass">
          <h3>Product not found</h3>
          <p>It may have been unpublished.</p>
          <Link href="/shop" className="btn-glass">Back to the shop</Link>
        </div>
      </main>
    );
  }

  const chosen = variant ?? product.variants[0] ?? "";
  const inStock = product.stock > 0;
  const still = !caps.ready || caps.reduced || !caps.webgl;

  return (
    <main className="inner pdp">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/shop">Shop</Link> <span>/</span> {categoryName(categories, product.collection)} <span>/</span> {product.title}
      </nav>

      <div className="pdp-grid">
        <section className="pdp-viewer" aria-label="Product">
          <div className="pdp-canvas">
            {product.video || product.videoUrl ? (
              <AlphaVideo
                src={product.video ?? ""}
                url={product.videoUrl}
                mode={product.videoMode}
                poster={product.imageUrl}
                aspect={product.videoAspect ?? 1}
                still={still}
                className="pdp-video"
              />
            ) : product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={product.imageUrl} alt={product.title} />
            ) : (
              <ProductArt accent={product.accent} className="pdp-art" />
            )}
          </div>
        </section>

        <section className="pdp-info glass">
          <p className="eyebrow">{categoryName(categories, product.collection)}</p>
          <div className="pdp-titlerow">
            <h1>{product.title}</h1>
            <BookmarkButton productId={product.id} />
          </div>
          <p className="lead">{product.tagline}</p>
          <p className="pdp-price">{formatMoney(product.price)}</p>
          <p className={`pdp-stock${inStock ? "" : " out"}`}>{inStock ? "In stock" : "Out of stock"}</p>

          {product.variants.length > 1 ? (
            <div className="pdp-field">
              <span>Option</span>
              <div className="chips" role="group" aria-label="Option">
                {product.variants.map((v) => (
                  <button type="button" key={v} aria-pressed={v === chosen} onClick={() => setVariant(v)}>{v}</button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="pdp-field">
            <span>Quantity</span>
            <div className="qty">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity">+</button>
            </div>
          </div>

          <div className="pdp-actions">
            <button
              type="button"
              className="btn-glass btn-strong btn-wide"
              disabled={!inStock}
              onClick={() => {
                addToCart(product.id, chosen, qty);
                openDrawer();
              }}
            >
              Add to cart
            </button>
            <button
              type="button"
              className="btn-glass btn-wide"
              disabled={!inStock}
              onClick={() => {
                addToCart(product.id, chosen, qty);
                router.push("/checkout");
              }}
            >
              Buy now
            </button>
          </div>

          <p className="pdp-desc">{product.description}</p>
          <h2>Benefits</h2>
          <ul className="pdp-list">
            {product.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
