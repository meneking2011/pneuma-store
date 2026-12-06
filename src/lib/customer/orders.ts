"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../firebase/client";
import type { AdminOrder } from "../control/types";

/** The signed-in shopper's own orders (Firestore rules only allow reading orders whose userId matches). */
export function useMyOrders(uid: string | undefined) {
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  useEffect(() => {
    if (!uid || !db) {
      queueMicrotask(() => setOrders([]));
      return;
    }
    // One equality filter only, so no composite index is needed. Sorted here instead.
    return onSnapshot(
      query(collection(db, "orders"), where("userId", "==", uid)),
      (snap) =>
        setOrders(
          snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<AdminOrder, "id">) }))
            .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
        ),
      () => setOrders([]),
    );
  }, [uid]);
  return { orders: orders ?? [], loading: orders === null };
}
