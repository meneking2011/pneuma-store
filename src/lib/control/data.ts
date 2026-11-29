"use client";

import { useEffect, useMemo, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query, updateDoc, doc } from "firebase/firestore";
import { db } from "../firebase/client";
import type { Product } from "../catalog/types";
import type { AdminOrder, OrderStatus } from "./types";

/* ---------------- Orders ---------------- */

export function demoOrders(products: Product[]): AdminOrder[] {
  const names = ["Amara Okafor", "Daniel Kim", "Sofia Martins", "Liam Walker", "Chen Wei", "Ines Duarte"];
  const methods = ["Stripe", "Visa card", "Paystack", "PayPal", "Bank transfer", "Mastercard"];
  const statuses: OrderStatus[] = ["paid", "pending", "fulfilled", "paid", "pending", "cancelled"];
  const list = products.length > 0 ? products : [];
  return names.map((name, i) => {
    const p = list[i % Math.max(1, list.length)];
    return {
      id: `demo-${i}`,
      number: `#10${42 + i}`,
      createdAt: Date.now() - i * 86_400_000 * 0.7,
      customerName: name,
      email: `${name.split(" ")[0].toLowerCase()}@example.com`,
      productId: p?.id ?? "",
      productTitle: p?.title ?? "Product",
      imageUrl: p?.imageUrl,
      amount: p?.price ?? 0,
      method: methods[i],
      status: statuses[i],
    };
  });
}

/** Live orders (admin only). `demo` is true when there are none yet and example rows are shown. */
export function useOrders(products: Product[]) {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);

  useEffect(() => {
    if (!db) {
      setOrders([]);
      return;
    }
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"), limit(300));
    return onSnapshot(
      q,
      (snap) => setOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminOrder, "id">) }))),
      () => setOrders([]),
    );
  }, []);

  const demo = orders !== null && orders.length === 0;
  const rows = useMemo(() => (orders === null ? [] : demo ? demoOrders(products) : orders), [orders, demo, products]);
  return { orders: rows, demo, loading: orders === null };
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  if (!db || id.startsWith("demo-")) return;
  await updateDoc(doc(db, "orders", id), { status });
}

/* ---------------- Analytics ---------------- */

export type TrackEvent = { t: number; type: "visit" | "click"; path: string; label: string; ip: string; deviceId: string; country: string };

function demoEvents(): TrackEvent[] {
  const ips = ["102.89.34.12", "41.58.201.7", "81.2.69.160", "203.0.113.44", "198.51.100.23"];
  const paths = ["/", "/shop", "/product/neck-pillow", "/product/solar-fan", "/collections/solar", "/checkout"];
  const labels = ["Explore Collection →", "Add to cart", "Shop", "Checkout", "Bag"];
  const out: TrackEvent[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 90; i++) {
    const ip = ips[Math.floor(rnd() * ips.length)];
    const type = rnd() < 0.55 ? "visit" : "click";
    out.push({
      t: Date.now() - Math.floor(rnd() * 6 * 86_400_000),
      type,
      path: paths[Math.floor(rnd() * paths.length)],
      label: type === "click" ? labels[Math.floor(rnd() * labels.length)] : "",
      ip,
      deviceId: `dev-${ips.indexOf(ip)}${rnd() < 0.3 ? "b" : "a"}`,
      country: ["NG", "NG", "GB", "AU", "US"][ips.indexOf(ip)],
    });
  }
  return out;
}

export function useAnalytics() {
  const [events, setEvents] = useState<TrackEvent[] | null>(null);

  useEffect(() => {
    if (!db) {
      setEvents([]);
      return;
    }
    const q = query(collection(db, "analytics_batches"), orderBy("at", "desc"), limit(400));
    return onSnapshot(
      q,
      (snap) => {
        const out: TrackEvent[] = [];
        snap.docs.forEach((d) => {
          const data = d.data() as { ip?: string; deviceId?: string; country?: string; events?: Partial<TrackEvent>[] };
          (data.events ?? []).forEach((e) =>
            out.push({
              t: Number(e.t) || 0,
              type: e.type === "click" ? "click" : "visit",
              path: e.path ?? "",
              label: e.label ?? "",
              ip: data.ip ?? "unknown",
              deviceId: data.deviceId ?? "",
              country: data.country ?? "",
            }),
          );
        });
        setEvents(out);
      },
      () => setEvents([]),
    );
  }, []);

  const demo = events !== null && events.length === 0;
  const rows = useMemo(() => (events === null ? [] : demo ? demoEvents() : events), [events, demo]);
  return { events: rows, demo, loading: events === null };
}
