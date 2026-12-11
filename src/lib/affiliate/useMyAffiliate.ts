"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/client";
import { useCustomer } from "@/components/store/CustomerProvider";

export type MyAffiliate = { code: string; name: string; email: string; whatsapp: string; clicks?: number; totalSales?: number; totalEarned?: number; totalPaid?: number };
export type MyReferral = { id: string; orderId: string; sellPrice: number; commission: number; rate?: number; status: "pending" | "unpaid" | "paid" | "cancelled"; createdAt: number; payoutDate?: string };
export type MyPayout = { accountName?: string; accountNumber?: string; bank?: string; country?: string; routingNumber?: string; swiftIban?: string; note?: string; confirmedAt?: number };

/** Watches the signed-in affiliate record; pass includeDetails for dashboard-only referrals and payout data. */
export function useMyAffiliate({ includeDetails = false }: { includeDetails?: boolean } = {}) {
  const { user, ready } = useCustomer();
  const userId = user?.uid ?? null;
  const [aff, setAff] = useState<MyAffiliate | null | undefined>(undefined);
  const [referrals, setReferrals] = useState<MyReferral[]>([]);
  const [payout, setPayout] = useState<MyPayout | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!userId || !db) {
      queueMicrotask(() => {
        setAff(null);
        setReferrals([]);
        setPayout(null);
      });
      return;
    }
    const offs = [
      onSnapshot(doc(db, "affiliates", userId), (s) => setAff(s.exists() ? (s.data() as MyAffiliate) : null), () => setAff(null)),
    ];
    if (includeDetails) {
      offs.push(
        onSnapshot(
          query(collection(db, "referrals"), where("affiliateUid", "==", userId)),
          (s) => setReferrals(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MyReferral, "id">) })).sort((a, b) => b.createdAt - a.createdAt)),
          () => undefined,
        ),
        onSnapshot(doc(db, "affiliate_payout", userId), (s) => setPayout(s.exists() ? (s.data() as MyPayout) : null), () => undefined),
      );
    } else {
      queueMicrotask(() => {
        setReferrals([]);
        setPayout(null);
      });
    }
    return () => offs.forEach((o) => o());
  }, [userId, ready, includeDetails]);

  return { user, ready, aff, referrals, payout, loading: !ready || aff === undefined };
}
