import { collection, doc, limit, onSnapshot, query, where, type Unsubscribe } from "firebase/firestore";
import { db } from "./client";

/** Document: site_content/home. Every field is optional, so an empty document is valid. */
export type SiteHome = {
  /** Image shown when WebGL is unavailable or the visitor prefers reduced motion. */
  heroPosterUrl?: string;
  /** Four short labels for the exploded layers, top to bottom. */
  layerLabels?: string[];
};

/** Collection: reviews. Only documents with status "published" are readable by the public. */
export type Review = { id: string; name: string; rating: number; body: string };

/** Live subscription to site_content/home. Calls back with null when missing or unconfigured. */
export function subscribeToSiteHome(onHome: (home: SiteHome | null) => void): Unsubscribe | null {
  if (!db) {
    onHome(null);
    return null;
  }
  return onSnapshot(
    doc(db, "site_content", "home"),
    (snapshot) => onHome(snapshot.exists() ? (snapshot.data() as SiteHome) : null),
    () => onHome(null),
  );
}

/** Live subscription to published reviews. An empty collection stays genuinely empty. */
export function subscribeToPublishedReviews(onReviews: (reviews: Review[]) => void): Unsubscribe | null {
  if (!db) {
    onReviews([]);
    return null;
  }
  const q = query(collection(db, "reviews"), where("status", "==", "published"), limit(6));
  return onSnapshot(
    q,
    (snapshot) => onReviews(snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as Review[]),
    () => onReviews([]),
  );
}
