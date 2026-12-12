import { collection, getDocs, query, where, type DocumentData } from "firebase/firestore";
import { db } from "./client";

export type StoreProduct = DocumentData & { id: string; title: string; status: "published" };
const publishedProductsQuery = () => query(collection(db!, "products"), where("status", "==", "published"));
const mapProducts = (snapshot: Awaited<ReturnType<typeof getDocs>>) =>
  snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as DocumentData) })) as StoreProduct[];

/**
 * Reads the published catalog from the server. The device's saved copy is deliberately NOT shown first any more:
 * it could still contain products the owner has already deleted.
 */
export async function fetchPublishedProducts(_onCached?: (items: StoreProduct[]) => void): Promise<StoreProduct[]> {
  if (!db) return [];
  return mapProducts(await getDocs(publishedProductsQuery()));
}
