"use client";

import { useEffect, useState } from "react";
import { useStore } from "./StoreProvider";
import { useCurrency } from "../../lib/currency/store";
import { productDiscountPct, wasPrice } from "../../lib/catalog/live";
import type { Product } from "../../lib/catalog/types";

/**
 * The price you set is the price charged, shown as the NEW price.
 * When a sale applies (this product's own %, otherwise the store-wide sale), a struck-through old price is shown next to it:
 * the real price raised by that %.
 */
export default function Price({ product, tag = false }: { product: Pick<Product, "price" | "discountPercent">; tag?: boolean }) {
  const { promos } = useStore();
  const { format } = useCurrency();
  const [now, setNow] = useState(0);
  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const pct = productDiscountPct(product.discountPercent, promos, now);
  if (pct <= 0 || product.price <= 0) return <span className="price"><b>{format(product.price)}</b></span>;
  return (
    <span className="price">
      <s className="price-was" aria-label="Old price">{format(wasPrice(product.price, pct))}</s>
      <b>{format(product.price)}</b>
      {tag ? <span className="price-tag">-{pct}%</span> : null}
    </span>
  );
}
