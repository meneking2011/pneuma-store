/**
 * Store-wide settings. One global store, one currency.
 * Change them in Vercel (Project Settings, Environment Variables) without touching code:
 *   NEXT_PUBLIC_STORE_CURRENCY       ISO currency code, e.g. "USD", "EUR", "GBP"
 *   NEXT_PUBLIC_FREE_DELIVERY_OVER   order value above which delivery is free
 *   NEXT_PUBLIC_DELIVERY_FEE         delivery fee below that value
 * Later these move into Firestore `settings`.
 */
export const STORE = {
  currency: process.env.NEXT_PUBLIC_STORE_CURRENCY || "USD",
  freeDeliveryOver: Number(process.env.NEXT_PUBLIC_FREE_DELIVERY_OVER) || 100,
  deliveryFee: Number(process.env.NEXT_PUBLIC_DELIVERY_FEE) || 8,
};

/** Apply settings published from the Control Center on top of the env defaults. */
export function applySettings(next: Partial<typeof STORE>) {
  if (next.currency) STORE.currency = next.currency;
  if (typeof next.freeDeliveryOver === "number" && next.freeDeliveryOver >= 0) STORE.freeDeliveryOver = next.freeDeliveryOver;
  if (typeof next.deliveryFee === "number" && next.deliveryFee >= 0) STORE.deliveryFee = next.deliveryFee;
}
