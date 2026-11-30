"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useStore } from "./StoreProvider";
import { useCustomer } from "./CustomerProvider";
import ProductArt from "./ProductArt";
import { useCurrency } from "../../lib/currency/store";
import { deliveryCost, isFreeDelivery } from "../../lib/catalog/delivery";
import { STORE } from "../../lib/catalog/settings";

export default function CartDrawer() {
  const { drawerOpen, closeDrawer, lines, products, setQty, removeLine } = useStore();
  const customer = useCustomer();
  const { format: formatMoney } = useCurrency();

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
  const dl = rows.map((r) => ({ productId: r.product.id, qty: r.line.qty, price: r.product.price }));
  const rule = STORE.freeDelivery;
  const delivery = deliveryCost(rule, STORE.deliveryFee, dl);
  const itemCount = rows.reduce((n, r) => n + r.line.qty, 0);
  const free = isFreeDelivery(rule, dl);

  // Free-delivery hint. Only shown when the owner turned a rule on in Control Center → Settings.
  let hint = "";
  let progress = 0;
  if (rule.mode === "all") {
    hint = "Free delivery on every order";
    progress = 1;
  } else if (rule.mode === "item_count") {
    const left = Math.max(0, rule.count - itemCount);
    hint = free ? "You have unlocked free delivery" : `Add ${left} more item${left === 1 ? "" : "s"} for free delivery`;
    progress = Math.min(1, itemCount / rule.count);
  } else if (rule.mode === "cart_total" && rule.threshold > 0) {
    hint = free ? "You have unlocked free delivery" : `${formatMoney(rule.threshold - subtotal)} away from free delivery`;
    progress = Math.min(1, subtotal / rule.threshold);
  } else if (rule.mode === "product" && rule.productId) {
    const p = products.find((x) => x.id === rule.productId);
    hint = free ? "You have unlocked free delivery" : `Free delivery when you add ${p?.title ?? "the featured product"}`;
    progress = free ? 1 : 0;
  }

  return (
    <div className={`drawer-root${drawerOpen ? " open" : ""}`} aria-hidden={!drawerOpen}>
      <div className="drawer-backdrop" onClick={closeDrawer} />
      <aside className="drawer glass" role="dialog" aria-modal="true" aria-label="Your bag">
        <header className="drawer-head">
          <h2>Your bag ({itemCount})</h2>
          <button type="button" className="icon-btn" onClick={closeDrawer} aria-label="Close bag">✕</button>
        </header>

        {hint ? (
          <div className="free-bar">
            <div className="free-track"><span style={{ width: `${progress * 100}%` }} /></div>
            <p>{hint}</p>
          </div>
        ) : null}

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
            <button type="button" className="btn-glass btn-strong btn-wide" onClick={() => { closeDrawer(); customer.checkout(); }}>Checkout</button>
          )}
        </footer>
      </aside>
    </div>
  );
}
