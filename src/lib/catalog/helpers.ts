import { STORE } from "./settings";

/** Formats a price in the store currency using its symbol only. */
export function formatMoney(amount: number): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: STORE.currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return amount.toFixed(2);
  }
}

/** Delivery cost for a given subtotal. */
export function deliveryFor(subtotal: number): number {
  return subtotal === 0 || subtotal >= STORE.freeDeliveryOver ? 0 : STORE.deliveryFee;
}
