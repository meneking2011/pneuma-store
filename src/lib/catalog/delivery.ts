/**
 * Delivery rules. Shared by the storefront and the server (checkout route) so both always agree.
 * The owner chooses the rule in Control Center → Settings → Delivery. Nothing is free by default.
 *   none        delivery is never free
 *   all         every order ships free
 *   item_count  free when the bag holds at least `count` items
 *   product     free when the bag contains the chosen product
 *   cart_total  free when the bag total reaches `threshold` (store base currency)
 */
export type FreeDeliveryMode = "none" | "all" | "item_count" | "product" | "cart_total";

export type FreeDelivery = {
  mode: FreeDeliveryMode;
  count: number;
  productId: string;
  threshold: number;
};

export const DEFAULT_FREE_DELIVERY: FreeDelivery = { mode: "none", count: 2, productId: "", threshold: 0 };

export type DeliveryLine = { productId: string; qty: number; price: number };

export function normalizeFreeDelivery(v: unknown): FreeDelivery {
  const o = (v && typeof v === "object" ? v : {}) as Partial<FreeDelivery>;
  const modes: FreeDeliveryMode[] = ["none", "all", "item_count", "product", "cart_total"];
  return {
    mode: modes.includes(o.mode as FreeDeliveryMode) ? (o.mode as FreeDeliveryMode) : "none",
    count: Math.max(1, Math.floor(Number(o.count) || 2)),
    productId: typeof o.productId === "string" ? o.productId : "",
    threshold: Math.max(0, Number(o.threshold) || 0),
  };
}

export function isFreeDelivery(rule: FreeDelivery, lines: DeliveryLine[]): boolean {
  if (lines.length === 0) return false;
  switch (rule.mode) {
    case "all":
      return true;
    case "item_count":
      return lines.reduce((n, l) => n + l.qty, 0) >= rule.count;
    case "product":
      return !!rule.productId && lines.some((l) => l.productId === rule.productId);
    case "cart_total":
      return rule.threshold > 0 && lines.reduce((s, l) => s + l.price * l.qty, 0) >= rule.threshold;
    default:
      return false;
  }
}

export function deliveryCost(rule: FreeDelivery, fee: number, lines: DeliveryLine[]): number {
  if (lines.length === 0) return 0;
  return isFreeDelivery(rule, lines) ? 0 : fee;
}
