import { collection, onSnapshot, query, where, type DocumentData, type Unsubscribe } from "firebase/firestore";
import { db } from "./client";
export type StoreProduct = DocumentData & { id: string; title: string; status: "published" };
/** Live subscription for published products. Empty catalogue stays genuinely empty. */
export function subscribeToPublishedProducts(onProducts: (items: StoreProduct[]) => void, onError?: (error: Error) => void): Unsubscribe | null {
  if (!db) { onProducts([]); return null; }
  const q = query(collection(db, "products"), where("status", "==", "published"));
  return onSnapshot(q, snapshot => onProducts(snapshot.docs.map(d => ({ id: d.id, ...d.data() })) as StoreProduct[]), error => onError?.(error));
}
