"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { fetchPublishedProducts } from "../../lib/firebase/products";
import { fetchLiveContent } from "../../lib/firebase/siteContent";
import { IMPORTED_FEATURED_PRODUCTS } from "../../lib/catalog/demo";
import { toProduct } from "../../lib/catalog/map";
import { DEFAULT_CATEGORIES, type Category, type Product } from "../../lib/catalog/types";
import { DEFAULT_PAYMENTS, DEFAULT_SETTINGS, type LiveContent, type PaymentsConfig, type Promo, type Review } from "../../lib/catalog/live";
import { applySettings } from "../../lib/catalog/settings";

export type CartLine = { productId: string; variant: string; qty: number };

type StoreContext = {
  products: Product[];
  categories: Category[];
  promos: Promo[];
  payments: PaymentsConfig;
  reviews: Review[];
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

/**
 * The bundled starter products are added after the published ones, EXCEPT any the owner deleted in Control Center
 * (their ids are published in `removedProducts`), so deleted products stay deleted.
 * The old four sample products (neck pillow etc.) are never shown any more.
 */
const withImportedCatalogProducts = (products: Product[], removed: Set<string> = new Set()): Product[] => {
  const productIds = new Set(products.map((product) => product.id));
  return [...products, ...IMPORTED_FEATURED_PRODUCTS.filter((product) => !productIds.has(product.id) && !removed.has(product.id))];
};

export default function StoreProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [live, setLive] = useState<Product[] | null>(null);
  const [removed, setRemoved] = useState<string[]>([]);
  const [published, setPublished] = useState<{ categories: Category[]; promos: Promo[]; payments: PaymentsConfig; reviews: Review[] }>({
    categories: DEFAULT_CATEGORIES,
    promos: [],
    payments: DEFAULT_PAYMENTS,
    reviews: [],
  });
  const [, bump] = useState(0);

  // Restore the cart (per-visitor convenience only).
  useEffect(() => {
    try {
      const raw = localStorage.getItem("pneuma.cart");
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const restoredLines = parsed.filter(isLine);
          queueMicrotask(() => setLines(restoredLines));
        }
      }
    } catch {
      /* storage unavailable: start empty */
    }
    queueMicrotask(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem("pneuma.cart", JSON.stringify(lines));
    } catch {
      /* ignore */
    }
  }, [lines, hydrated]);

  // Fast path: one small JSON file from the site's own server (cached at the edge) instead of waiting for the
  // Firebase connection to open. Products and published content appear as soon as it arrives.
  // The Firestore reads below stay as the back-up and simply confirm the same data.
  useEffect(() => {
    let active = true;
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 10_000);
    fetch("/api/catalog", { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("catalog"))))
      .then((j: { products?: Array<Record<string, unknown> & { id: string }>; live?: Partial<LiveContent> | null; removedProducts?: string[] }) => {
        if (!active || !Array.isArray(j.products)) return;
        setRemoved(Array.isArray(j.removedProducts) ? j.removedProducts : []);
        setLive(j.products.map((d) => toProduct(d as never)));
        const doc = j.live;
        if (doc) {
          if (doc.settings) applySettings({ ...DEFAULT_SETTINGS, ...doc.settings });
          setPublished({
            categories: doc.categories && doc.categories.length > 0 ? doc.categories : DEFAULT_CATEGORIES,
            promos: doc.promos ?? [],
            payments: doc.payments ? { ...DEFAULT_PAYMENTS, ...doc.payments } : DEFAULT_PAYMENTS,
            reviews: doc.reviews ?? [],
          });
          bump((n) => n + 1);
        }
      })
      .catch(() => undefined)
      .finally(() => window.clearTimeout(timer));
    return () => {
      active = false;
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, []);

  // Read the full published catalog once, then refresh only after a visitor returns to a stale tab.
  useEffect(() => {
    let active = true;
    let inFlight = false;
    let refreshedAt = 0;
    const apply = (items: Awaited<ReturnType<typeof fetchPublishedProducts>>) => {
      if (active) setLive(items.map(toProduct));
    };
    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        apply(await fetchPublishedProducts());
      } catch {
        if (active) setLive((current) => current ?? []);
      } finally {
        refreshedAt = Date.now();
        inFlight = false;
      }
    };
    const refreshIfStale = () => {
      if (!document.hidden && Date.now() - refreshedAt >= 300_000) void load();
    };
    void load();
    const timer = window.setTimeout(() => setLive((current) => current ?? []), 15000);
    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    return () => {
      active = false;
      window.clearTimeout(timer);
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, []);

  // Read published settings once; a background tab refreshes after it has been idle for five minutes.
  useEffect(() => {
    let active = true;
    let inFlight = false;
    let refreshedAt = 0;
    const apply = (doc: Awaited<ReturnType<typeof fetchLiveContent>>) => {
      if (!active || !doc) return;
      if (doc.settings) applySettings({ ...DEFAULT_SETTINGS, ...doc.settings });
      setPublished({
        categories: doc.categories && doc.categories.length > 0 ? doc.categories : DEFAULT_CATEGORIES,
        promos: doc.promos ?? [],
        payments: doc.payments ? { ...DEFAULT_PAYMENTS, ...doc.payments } : DEFAULT_PAYMENTS,
        reviews: doc.reviews ?? [],
      });
      setRemoved(Array.isArray(doc.removedProducts) ? doc.removedProducts : []);
      bump((n) => n + 1);
    };
    const load = async () => {
      if (inFlight) return;
      inFlight = true;
      try {
        apply(await fetchLiveContent(apply));
      } catch {
        // Keep the last known settings available when the network is offline.
      } finally {
        refreshedAt = Date.now();
        inFlight = false;
      }
    };
    const refreshIfStale = () => {
      if (!document.hidden && Date.now() - refreshedAt >= 300_000) void load();
    };
    void load();
    window.addEventListener("focus", refreshIfStale);
    document.addEventListener("visibilitychange", refreshIfStale);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshIfStale);
      document.removeEventListener("visibilitychange", refreshIfStale);
    };
  }, []);

  // Clean out leftovers: items saved in this browser for products that no longer exist in the live catalogue
  // (for example after the catalogue was replaced). They were invisible in the bag but still counted.
  // Only done once the real catalogue has loaded, so a slow or offline start never empties someone's bag.
  useEffect(() => {
    if (!hydrated || !live || live.length === 0) return;
    const ids = new Set(withImportedCatalogProducts(live, new Set(removed)).map((p) => p.id));
    queueMicrotask(() => {
      setLines((current) => {
        const next = current.filter((l) => ids.has(l.productId));
        return next.length === current.length ? current : next;
      });
    });
  }, [live, hydrated, removed]);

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

  const clearCart = useCallback(() => {
    // Also wipe the saved copy, so a cart that has not finished loading from the device cannot come back after payment.
    try {
      localStorage.removeItem("pneuma.cart");
    } catch {
      /* ignore */
    }
    setLines([]);
  }, []);

  const value = useMemo<StoreContext>(() => {
    const products = live === null ? [] : withImportedCatalogProducts(live, new Set(removed));
    // Once the real catalogue is known, only count items that still exist in it, so the header number always matches the bag.
    const known = live && live.length > 0 ? new Set(products.map((p) => p.id)) : null;
    const shown = known ? lines.filter((l) => known.has(l.productId)) : lines;
    return {
      products,
      categories: published.categories,
      promos: published.promos,
      payments: published.payments,
      reviews: published.reviews,
      loading: live === null,
      isDemo: live !== null && live.length === 0,
      lines: shown,
      count: shown.reduce((n, l) => n + l.qty, 0),
      clearCart,
      addToCart,
      setQty,
      removeLine,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
    };
  }, [live, removed, published, lines, drawerOpen, clearCart, addToCart, setQty, removeLine]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
