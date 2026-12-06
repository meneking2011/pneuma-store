"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/client";
import { useCustomer } from "@/components/store/CustomerProvider";

export type MyAffiliate = { code: string; name: string; email: string; whatsapp: string; clicks?: number; totalSales?: number; totalEarned?: number; totalPaid?: number };
export type MyReferral = { id: string; orderId: string; sellPrice: number; commission: number; rate?: number; status: "pending" | "unpaid" | "paid" | "cancelled"; createdAt: number; payoutDate?: string };
export type MyPayout = { accountName?: string; accountNumber?: string; bank?: string; country?: string; routingNumber?: string; swiftIban?: string; note?: string; confirmedAt?: number };

/** The signed-in shopper's own affiliate record, referrals and payout account (Firestore rules limit each to its owner). */
export function useMyAffiliate() {
  const { user, ready } = useCustomer();
  const [aff, setAff] = useState<MyAffiliate | null | undefined>(undefined);
  const [referrals, setReferrals] = useState<MyReferral[]>([]);
  const [payout, setPayout] = useState<MyPayout | null>(null);

  useEffect(() => {
    if (!ready) return;
    if (!user || !db) {
      queueMicrotask(() => setAff(null));
      return;
    }
    const offs = [
      onSnapshot(doc(db, "affiliates", user.uid), (s) => setAff(s.exists() ? (s.data() as MyAffiliate) : null), () => setAff(null)),
      onSnapshot(
        query(collection(db, "referrals"), where("affiliateUid", "==", user.uid)),
        (s) => setReferrals(s.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MyReferral, "id">) })).sort((a, b) => b.createdAt - a.createdAt)),
        () => undefined,
      ),
      onSnapshot(doc(db, "affiliate_payout", user.uid), (s) => setPayout(s.exists() ? (s.data() as MyPayout) : null), () => undefined),
    ];
    return () => offs.forEach((o) => o());
  }, [user, ready]);

  return { user, ready, aff, referrals, payout, loading: !ready || aff === undefined };
}
