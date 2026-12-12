"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { TRACKING_STAGES } from "../control/types";
import { useMyOrders } from "./orders";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/client";
import { useMyAffiliate, type MyReferral } from "../affiliate/useMyAffiliate";

export type SeenKind = "orders" | "affiliate";
const EVENT = "pneuma-seen";
const key = (uid: string, kind: SeenKind) => `pneuma.seen.${kind}.${uid}`;

const readSeen = (uid: string, kind: SeenKind): Record<string, number> | null => {
  try {
    const raw = localStorage.getItem(key(uid, kind));
    return raw ? (JSON.parse(raw) as Record<string, number>) : null;
  } catch {
    return null;
  }
};
const writeSeen = (uid: string, kind: SeenKind, value: Record<string, number>) => {
  try {
    localStorage.setItem(key(uid, kind), JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* counters just stay on */
  }
};

/**
 * Counts "new things" for the shopper: every piece of order information (placed, paid, each tracking step,
 * tracking number, carrier link, cancellation) and every affiliate event (referral, earned, paid) is one point.
 * A point is "new" until the shopper opens the matching page. The seen state lives on this device only.
 */
export function useUnread() {
  const { user, ready, aff } = useMyAffiliate();
  const [referrals, setReferrals] = useState<MyReferral[]>([]);
  const { orders, loading } = useMyOrders(user?.uid);
  const uid = user?.uid;
  // Only affiliates read their referrals here (just the list, no payout details), so other shoppers pay nothing extra.
  const isAff = Boolean(aff);
  useEffect(() => {
    if (!uid || !isAff || !db) return;
    return onSnapshot(
      query(collection(db, "referrals"), where("affiliateUid", "==", uid)),
      (s) => setReferrals(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MyReferral, "id">) }))),
      () => undefined,
    );
  }, [uid, isAff]);
  const [tick, setTick] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    const on = () => setTick((n) => n + 1);
    window.addEventListener(EVENT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(EVENT, on);
      window.removeEventListener("storage", on);
    };
  }, []);

  const orderPoints = useMemo(() => {
    const out: Record<string, number> = {};
    for (const o of orders) {
      const paid = o.status === "paid" || o.status === "fulfilled" ? 1 : 0;
      const stage = Math.max(0, TRACKING_STAGES.findIndex((s) => s.id === (o.trackingStage ?? "placed")));
      out[o.id] = 1 + paid + (paid ? stage : 0) + (o.trackingNumber ? 1 : 0) + (o.trackingUrl ? 1 : 0) + (o.status === "cancelled" ? 1 : 0);
    }
    return out;
  }, [orders]);

  const affiliatePoints = useMemo(() => {
    if (!aff) return 0;
    return referrals.filter((r) => r.status !== "cancelled").length + referrals.filter((r) => r.status === "unpaid" || r.status === "paid").length + referrals.filter((r) => r.status === "paid").length;
  }, [aff, referrals]);

  const ordersReady = Boolean(uid) && !loading;
  const ordersUnread = useMemo(() => {
    void tick;
    if (!uid || !ordersReady || now === null) return 0;
    const seen = readSeen(uid, "orders");
    let total = 0;
    for (const o of orders) {
      const p = orderPoints[o.id] ?? 0;
      // First time on this device: orders older than a day count as already seen, so an old history is not shown as "new".
      const base = seen ? seen[o.id] ?? 0 : now - (o.createdAt ?? 0) > 86_400_000 ? p : 0;
      total += Math.max(0, p - base);
    }
    return total;
  }, [uid, ordersReady, orders, orderPoints, tick, now]);

  const affiliateUnread = useMemo(() => {
    void tick;
    if (!uid || !aff) return 0;
    const seen = readSeen(uid, "affiliate");
    return Math.max(0, affiliatePoints - (seen?.n ?? 0));
  }, [uid, aff, affiliatePoints, tick]);

  const markSeen = useCallback(
    (kind: SeenKind) => {
      if (!uid) return;
      if (kind === "orders") {
        if (!ordersReady) return;
        writeSeen(uid, "orders", orderPoints);
      } else if (aff) {
        writeSeen(uid, "affiliate", { n: affiliatePoints });
      }
    },
    [uid, ordersReady, orderPoints, aff, affiliatePoints],
  );

  return { ready, signedIn: Boolean(uid), isAffiliate: Boolean(aff), ordersUnread, affiliateUnread, total: ordersUnread + affiliateUnread, markSeen };
}
