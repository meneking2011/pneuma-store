"use client";

import { useControl } from "@/lib/control/ControlProvider";

export default function SettingsPage() {
  const { draft, edit, user, access } = useControl();
  if (!draft) return null;
  const s = draft.settings;
  const set = (patch: Partial<typeof s>) => edit((d) => ({ ...d, settings: { ...d.settings, ...patch } }));

  return (
    <>
      <div className="cc-head"><h1>Settings</h1></div>
      <div className="cc-grid2">
        <div className="cc-card">
          <h2>Store</h2>
          <label className="cc-field">Store name<input value={s.storeName} onChange={(e) => set({ storeName: e.target.value })} /></label>
          <label className="cc-field">Currency code<input value={s.currency} maxLength={3} onChange={(e) => set({ currency: e.target.value.toUpperCase() })} /><small>One currency for the whole store, for example USD, EUR, GBP, NGN. Shown as a symbol.</small></label>
        </div>
        <div className="cc-card">
          <h2>Delivery</h2>
          <label className="cc-field">Flat delivery fee<input type="number" min="0" step="0.01" value={s.deliveryFee} onChange={(e) => set({ deliveryFee: Math.max(0, Number(e.target.value) || 0) })} /></label>
          <label className="cc-field">Free delivery above<input type="number" min="0" step="1" value={s.freeDeliveryOver} onChange={(e) => set({ freeDeliveryOver: Math.max(0, Number(e.target.value) || 0) })} /></label>
        </div>
        <div className="cc-card">
          <h2>Account</h2>
          <p className="cc-muted">{access === "local" ? "Preview mode (Firebase not connected)." : `Signed in as ${user?.email ?? "unknown"}.`}</p>
        </div>
      </div>
    </>
  );
}
