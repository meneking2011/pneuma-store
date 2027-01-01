"use client";

import { useEffect, useState } from "react";
import { arrayUnion, collection, limit, onSnapshot, orderBy, query, updateDoc, doc, getDocs, writeBatch } from "firebase/firestore";
import { auth, db } from "../firebase/controlClient";
import { TRACKING_STAGES, type AdminOrder, type OrderStatus, type TrackingStage } from "./types";

/* ---------------- Orders ---------------- */

/** Live orders (admin only). */
export function useOrders() {
  const [orders, setOrders] = useState<AdminOrder[] | null>(() => (db ? null : []));

  useEffect(() => {
    if (!db) return;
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

const ANALYTICS_LIMIT = 3000;

export type TrackEvent = { t: number; type: "visit" | "click"; path: string; label: string; ip: string; deviceId: string; country: string; ua: string };

export function useAnalytics() {
  const [capped, setCapped] = useState(false);
  const [events, setEvents] = useState<TrackEvent[] | null>(() => (db ? null : []));

  useEffect(() => {
    if (!db) return;
    const q = query(collection(db, "analytics_batches"), orderBy("at", "desc"), limit(ANALYTICS_LIMIT));
    return onSnapshot(
      q,
      (snap) => {
        const out: TrackEvent[] = [];
        snap.docs.forEach((d) => {
          const data = d.data() as { ip?: string; deviceId?: string; country?: string; ua?: string; events?: Partial<TrackEvent>[] };
          (data.events ?? []).forEach((e) =>
            out.push({
              t: Number(e.t) || 0,
              type: e.type === "click" ? "click" : "visit",
              path: e.path ?? "",
              label: e.label ?? "",
              ip: data.ip ?? "unknown",
              deviceId: data.deviceId ?? "",
              country: data.country ?? "",
              ua: data.ua ?? "",
            }),
          );
        });
        setEvents(out);
        setCapped(snap.size >= ANALYTICS_LIMIT);
      },
      () => setEvents([]),
    );
  }, []);

  return { events: events ?? [], loading: events === null, capped };
}

/** Permanently deletes every stored visit and click (admin only; needs the delete rule in firestore.rules). */
export async function resetAnalytics() {
  if (!db) return;
  for (;;) {
    const snap = await getDocs(query(collection(db, "analytics_batches"), limit(400)));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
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

/* ---------------- Affiliates ---------------- */

export type AdminAffiliate = { id: string; code: string; name: string; email: string; whatsapp: string; clicks?: number; totalSales?: number; totalEarned?: number; totalPaid?: number; customRate?: number | null };
export type AdminReferral = {
  id: string;
  affiliateUid: string;
  code: string;
  affiliateName?: string;
  orderId: string;
  sellPrice: number;
  commission: number;
  rate?: number;
  status: "pending" | "unpaid" | "paid" | "cancelled";
  createdAt: number;
  settledAt?: number;
  paidAt?: number;
  payoutDate?: string;
  payoutMethod?: string;
  clawback?: boolean;
};
export type AdminPayout = { id: string; accountName?: string; accountNumber?: string; bank?: string; country?: string; routingNumber?: string; swiftIban?: string; note?: string; confirmedAt?: number };

/** Live affiliate data for the Affiliates page (admin only). */
export function useAffiliateAdmin() {
  const [affiliates, setAffiliates] = useState<AdminAffiliate[] | null>(() => (db ? null : []));
  const [referrals, setReferrals] = useState<AdminReferral[]>([]);
  const [payouts, setPayouts] = useState<Record<string, AdminPayout>>({});
  useEffect(() => {
    if (!db) return;
    const offs = [
      onSnapshot(collection(db, "affiliates"), (s) => setAffiliates(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminAffiliate, "id">) }))), () => setAffiliates([])),
      onSnapshot(query(collection(db, "referrals"), orderBy("createdAt", "desc"), limit(1000)), (s) => setReferrals(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminReferral, "id">) }))), () => undefined),
      onSnapshot(collection(db, "affiliate_payout"), (s) => setPayouts(Object.fromEntries(s.docs.map((d) => [d.id, { id: d.id, ...(d.data() as Omit<AdminPayout, "id">) }]))), () => undefined),
    ];
    return () => offs.forEach((o) => o());
  }, []);
  return { affiliates: affiliates ?? [], referrals, payouts, loading: affiliates === null };
}

/** Owner-only: marks referrals as paid out. */
export async function markReferralsPaid(referralIds: string[], payoutMethod: string, payoutDate: string) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/admin/affiliate-payout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: token, referralIds, payoutMethod, payoutDate }),
  });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Request failed");
}

/** Owner-only: personal commission % for one affiliate (null = use the normal rules). */
export async function setAffiliateRate(uid: string, rate: number | null) {
  const token = await auth?.currentUser?.getIdToken();
  if (!token) throw new Error("Not signed in");
  const res = await fetch("/api/admin/affiliate-rate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token, uid, rate }) });
  if (!res.ok) throw new Error(((await res.json().catch(() => ({}))) as { error?: string }).error || "Request failed");
}
