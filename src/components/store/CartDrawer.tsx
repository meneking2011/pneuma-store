"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useStore } from "./StoreProvider";
import ProductArt from "./ProductArt";
import { deliveryFor, formatMoney } from "../../lib/catalog/helpers";
import { STORE } from "../../lib/catalog/settings";

export default function CartDrawer() {
  const { drawerOpen, closeDrawer, lines, products, setQty, removeLine } = useStore();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  const rows = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.productId);
    return product ? [{ line, product }] : [];
  });

  const subtotal = rows.reduce((sum, r) => sum + r.product.price * r.line.qty, 0);
  const delivery = deliveryFor(subtotal);
  const free = subtotal >= STORE.freeDeliveryOver;
  const progress = Math.min(1, subtotal / STORE.freeDeliveryOver);
  const itemCount = rows.reduce((n, r) => n + r.line.qty, 0);

  return (
    <div className={`drawer-root${drawerOpen ? " open" : ""}`} aria-hidden={!drawerOpen}>
      <div className="drawer-backdrop" onClick={closeDrawer} />
      <aside className="drawer glass" role="dialog" aria-modal="true" aria-label="Your bag">
        <header className="drawer-head">
          <h2>Your bag ({itemCount})</h2>
          <button type="button" className="icon-btn" onClick={closeDrawer} aria-label="Close bag">✕</button>
        </header>

        <div className="free-bar">
          <div className="free-track"><span style={{ width: `${progress * 100}%` }} /></div>
          <p>
            {rows.length === 0
              ? `Free delivery on orders over ${formatMoney(STORE.freeDeliveryOver)}`
              : free
                ? "You have unlocked free delivery"
                : `${formatMoney(STORE.freeDeliveryOver - subtotal)} away from free delivery`}
          </p>
        </div>

        <div className="drawer-body">
          {rows.length === 0 ? (
            <div className="drawer-empty">
              <p>Your bag is empty.</p>
              <Link href="/shop" className="btn-glass" onClick={closeDrawer}>Browse the shop</Link>
            </div>
          ) : (
            rows.map(({ line, product }) => (
              <div className="line" key={line.productId + line.variant}>
                {product.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="line-art" src={product.imageUrl} alt="" />
                ) : (
                  <ProductArt accent={product.accent} className="line-art" />
                )}
                <div className="line-info">
                  <Link href={`/product/${product.slug}`} onClick={closeDrawer}>{product.title}</Link>
                  {line.variant ? <small>{line.variant}</small> : null}
                  <b>{formatMoney(product.price)}</b>
                  <div className="qty">
                    <button type="button" onClick={() => setQty(line.productId, line.variant, line.qty - 1)} aria-label="Decrease quantity">−</button>
                    <span>{line.qty}</span>
                    <button type="button" onClick={() => setQty(line.productId, line.variant, line.qty + 1)} aria-label="Increase quantity">+</button>
                    <button type="button" className="remove" onClick={() => removeLine(line.productId, line.variant)}>Remove</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <footer className="drawer-foot">
          <dl>
            <div><dt>Subtotal</dt><dd>{formatMoney(subtotal)}</dd></div>
            <div><dt>Delivery</dt><dd>{rows.length === 0 ? "—" : delivery === 0 ? "Free" : formatMoney(delivery)}</dd></div>
            <div className="total"><dt>Total</dt><dd>{formatMoney(subtotal + delivery)}</dd></div>
          </dl>
          {rows.length === 0 ? (
            <button type="button" className="btn-glass btn-wide" disabled>Checkout</button>
          ) : (
            <Link href="/checkout" className="btn-glass btn-strong btn-wide" onClick={closeDrawer}>Checkout</Link>
          )}
        </footer>
      </aside>
    </div>
  );
}
