import { DEFAULT_FREE_DELIVERY, normalizeFreeDelivery, type FreeDelivery } from "./delivery";

/**
 * Store-wide settings. One global store; prices are entered in ONE base currency.
 * Shoppers can view prices in any currency (see lib/currency), but they are charged in the base currency.
 * Change defaults in Vercel (Project Settings, Environment Variables) without touching code:
 *   NEXT_PUBLIC_STORE_CURRENCY   ISO code of the base currency, default "USD"
 *   NEXT_PUBLIC_DELIVERY_FEE     flat delivery fee in the base currency
 * Free delivery is NOT set here. The owner sets it in Control Center → Settings.
 */
export const STORE: { currency: string; deliveryFee: number; freeDelivery: FreeDelivery } = {
  currency: process.env.NEXT_PUBLIC_STORE_CURRENCY || "USD",
  deliveryFee: Number(process.env.NEXT_PUBLIC_DELIVERY_FEE) || 8,
  freeDelivery: DEFAULT_FREE_DELIVERY,
};

/** Apply settings published from the Control Center on top of the env defaults. */
export function applySettings(next: { currency?: string; deliveryFee?: number; freeDelivery?: unknown }) {
  if (next.currency) STORE.currency = next.currency;
  if (typeof next.deliveryFee === "number" && next.deliveryFee >= 0) STORE.deliveryFee = next.deliveryFee;
  STORE.freeDelivery = normalizeFreeDelivery(next.freeDelivery);
}
