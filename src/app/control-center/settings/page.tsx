"use client";

import { useControl } from "@/lib/control/ControlProvider";
import { normalizeFreeDelivery, type FreeDeliveryMode } from "@/lib/catalog/delivery";

export default function SettingsPage() {
  const { draft, edit, user, access } = useControl();
  if (!draft) return null;
  const s = draft.settings;
  const set = (patch: Partial<typeof s>) => edit((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const fd = normalizeFreeDelivery(s.freeDelivery);
  const setFd = (patch: Partial<typeof fd>) => set({ freeDelivery: { ...fd, ...patch } });

  return (
    <>
      <div className="cc-head"><h1>Settings</h1></div>
      <div className="cc-grid2">
        <div className="cc-card">
          <h2>Store</h2>
          <label className="cc-field">Store name<input value={s.storeName} onChange={(e) => set({ storeName: e.target.value })} /></label>
          <label className="cc-field">Currency code<input value={s.currency} maxLength={3} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} /><small>The currency you type prices in, and the currency customers are charged in (keep USD). Shoppers see prices converted to their own currency and can change it from the header.</small></label>
        </div>
        <div className="cc-card">
          <h2>Delivery</h2>
          <label className="cc-field">Flat delivery fee<input type="number" min="0" step="0.01" value={s.deliveryFee} onChange={(e) => set({ deliveryFee: Math.max(0, Number(e.target.value) || 0) })} /></label>
          <label className="cc-field">Free delivery rule
            <select value={fd.mode} onChange={(e) => setFd({ mode: e.target.value as FreeDeliveryMode })}>
              <option value="none">No free delivery</option>
              <option value="all">Free delivery on every order</option>
              <option value="item_count">Free after a number of items in the bag</option>
              <option value="product">Free when one particular product is in the bag</option>
              <option value="cart_total">Free above a bag total</option>
            </select>
            <small>Nothing is free until you choose a rule here and publish.</small>
          </label>
          {fd.mode === "item_count" ? (
            <label className="cc-field">Items needed<input type="number" min="1" step="1" value={fd.count} onChange={(e) => setFd({ count: Math.max(1, Math.floor(Number(e.target.value) || 1)) })} /></label>
          ) : null}
          {fd.mode === "product" ? (
            <label className="cc-field">Which product
              <select value={fd.productId} onChange={(e) => setFd({ productId: e.target.value })}>
                <option value="">Choose a product…</option>
                {draft.products.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </label>
          ) : null}
          {fd.mode === "cart_total" ? (
            <label className="cc-field">Bag total ({s.currency})<input type="number" min="0" step="1" value={fd.threshold} onChange={(e) => setFd({ threshold: Math.max(0, Number(e.target.value) || 0) })} /></label>
          ) : null}
        </div>
        <div className="cc-card">
          <h2>Account</h2>
          <p className="cc-muted">{access === "local" ? "Preview mode (Firebase not connected)." : `Signed in as ${user?.email ?? "unknown"}.`}</p>
        </div>
      </div>
    </>
  );
}
