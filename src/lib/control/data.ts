"use client";

import { useEffect, useState } from "react";
import { arrayUnion, collection, limit, onSnapshot, orderBy, query, updateDoc, doc } from "firebase/firestore";
import { auth, db } from "../firebase/client";
import { TRACKING_STAGES, type AdminOrder, type OrderStatus, type TrackingStage } from "./types";

/* ---------------- Orders ---------------- */

/** Live orders (admin only). */
export function useOrders() {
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

  return { orders: orders ?? [], loading: orders === null };
}

/** Owner-only server call. It also sends the customer's "paid" email when the status becomes paid. */
async function adminCall(body: Record<string, unknown>) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/admin/order-status", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token, ...body }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Request failed");
}

export async function setOrderStatus(id: string, status: OrderStatus) {
  if (!db) return;
  await adminCall({ orderId: id, status });
}

/* ---------------- Analytics ---------------- */

export type TrackEvent = { t: number; type: "visit" | "click"; path: string; label: string; ip: string; deviceId: string; country: string };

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

  return { events: events ?? [], loading: events === null };
}

/** Saves tracking details; customers see them on their Orders page. */
export async function setOrderTracking(id: string, patch: { stage: TrackingStage; number: string; url: string }) {
  if (!db) return;
  const label = TRACKING_STAGES.find((t) => t.id === patch.stage)?.label ?? patch.stage;
  await updateDoc(doc(db, "orders", id), {
    trackingStage: patch.stage,
    trackingNumber: patch.number,
    trackingUrl: patch.url,
    history: arrayUnion({ at: Date.now(), label }),
  });
  if (patch.stage === "shipped") await adminCall({ orderId: id, trackingStage: "shipped" }).catch(() => undefined);
}
