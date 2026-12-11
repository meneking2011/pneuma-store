import { collection, doc, getDoc, getDocFromCache, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "./client";
import type { LiveContent } from "../catalog/live";

/** Document: site_content/home. Every field is optional, so an empty document is valid. */
export type SiteHome = {
  /** Image shown when WebGL is unavailable or the visitor prefers reduced motion. */
  heroPosterUrl?: string;
  /** Four short labels for the exploded layers, top to bottom. */
  layerLabels?: string[];
};

/** Collection: reviews. Only documents with status "published" are readable by the public. */
export type Review = { id: string; name: string; rating: number; body: string };

/** One-time read of `site_content/home`. */
export async function getSiteHome(onCached?: (home: SiteHome | null) => void): Promise<SiteHome | null> {
  if (!db) return null;
  const ref = doc(db, "site_content", "home");
  try {
    const cached = await getDocFromCache(ref);
    if (cached.exists()) onCached?.(cached.data() as SiteHome);
  } catch {
    // No local cache is normal on a first visit.
  }
  const snapshot = await getDoc(ref);
  return snapshot.exists() ? (snapshot.data() as SiteHome) : null;
}

/** One-time read of the latest six public reviews. */
export async function getPublishedReviews(): Promise<Review[]> {
  if (!db) return [];
  const snapshot = await getDocs(query(collection(db, "reviews"), where("status", "==", "published"), limit(6)));
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() })) as Review[];
}

/** Reads `site_content/live` once; cached content can render before a server refresh finishes. */
export async function fetchLiveContent(onCached?: (live: Partial<LiveContent> | null) => void): Promise<Partial<LiveContent> | null> {
  if (!db) return null;
  const ref = doc(db, "site_content", "live");
  try {
    const cached = await getDocFromCache(ref);
    if (cached.exists()) onCached?.(cached.data() as Partial<LiveContent>);
  } catch {
    // No local cache is normal on a first visit.
  }
  const snapshot = await getDoc(ref);
  return snapshot.exists() ? (snapshot.data() as Partial<LiveContent>) : null;
}
