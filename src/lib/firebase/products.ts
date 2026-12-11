import { collection, getDocs, getDocsFromCache, query, where, type DocumentData } from "firebase/firestore";
import { db } from "./client";

export type StoreProduct = DocumentData & { id: string; title: string; status: "published" };
const publishedProductsQuery = () => query(collection(db!, "products"), where("status", "==", "published"));
const mapProducts = (snapshot: Awaited<ReturnType<typeof getDocs>>) =>
  snapshot.docs.map((item) => ({ id: item.id, ...(item.data() as DocumentData) })) as StoreProduct[];

/** Reads the published catalog once; cached data can paint immediately while the server refresh completes. */
export async function fetchPublishedProducts(onCached?: (items: StoreProduct[]) => void): Promise<StoreProduct[]> {
  if (!db) return [];
  const q = publishedProductsQuery();
  try {
    const cached = await getDocsFromCache(q);
    if (!cached.empty) onCached?.(mapProducts(cached));
  } catch {
    // No local cache is normal on a first visit.
  }
  return mapProducts(await getDocs(q));
}
