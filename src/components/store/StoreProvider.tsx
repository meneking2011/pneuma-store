"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { subscribeToPublishedProducts } from "../../lib/firebase/products";
import { DEMO_PRODUCTS } from "../../lib/catalog/demo";
import { toProduct } from "../../lib/catalog/map";
import type { Product } from "../../lib/catalog/types";

export type CartLine = { productId: string; variant: string; qty: number };

type StoreContext = {
  products: Product[];
  loading: boolean;
  /** True while Firestore has no published products and the demo catalogue is showing. */
  isDemo: boolean;
  lines: CartLine[];
  count: number;
  clearCart: () => void;
  addToCart: (productId: string, variant: string, qty?: number) => void;
  setQty: (productId: string, variant: string, qty: number) => void;
  removeLine: (productId: string, variant: string) => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
};

const Ctx = createContext<StoreContext | null>(null);

export function useStore(): StoreContext {
  const value = useContext(Ctx);
  if (!value) throw new Error("useStore must be used inside StoreProvider");
  return value;
}

const isLine = (v: unknown): v is CartLine => {
  const l = v as CartLine;
  return !!l && typeof l.productId === "string" && typeof l.variant === "string" && typeof l.qty === "number" && l.qty > 0;
};

export default function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [live, setLive] = useState<Product[] | null>(null);

  // Restore the cart (per-visitor convenience only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pneuma.cart");
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setLines(parsed.filter(isLine));
      }
    } catch {
      /* storage unavailable: start empty */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("pneuma.cart", JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, hydrated]);

  // One live catalogue subscription for the whole app.
  useEffect(() => {
    const stop = subscribeToPublishedProducts(
      (items) => setLive(items.map(toProduct)),
      () => setLive([]),
    );
    return () => stop?.();
  }, []);

  const addToCart = useCallback((productId: string, variant: string, qty = 1) => {
    setLines((current) => {
      const i = current.findIndex((l) => l.productId === productId && l.variant === variant);
      if (i === -1) return [...current, { productId, variant, qty }];
      return current.map((l, idx) => (idx === i ? { ...l, qty: l.qty + qty } : l));
    });
  }, []);

  const setQty = useCallback((productId: string, variant: string, qty: number) => {
    setLines((current) =>
      current
        .map((l) => (l.productId === productId && l.variant === variant ? { ...l, qty } : l))
        .filter((l) => l.qty > 0),
    );
  }, []);

  const removeLine = useCallback((productId: string, variant: string) => {
    setLines((current) => current.filter((l) => !(l.productId === productId && l.variant === variant)));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const value = useMemo<StoreContext>(() => {
    const products = live === null ? [] : live.length > 0 ? live : DEMO_PRODUCTS;
    return {
      products,
      loading: live === null,
      isDemo: live !== null && live.length === 0,
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      clearCart,
      addToCart,
      setQty,
      removeLine,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    };
  }, [live, lines, drawerOpen, clearCart, addToCart, setQty, removeLine]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
