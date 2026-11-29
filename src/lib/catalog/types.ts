export type CollectionKey = "sleep-recovery" | "solar";

/** Storefront product. Real products come from Firestore `products` (status "published"). */
export type Product = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  collection: CollectionKey;
  /** One price in the store currency (see settings.ts). */
  price: number;
  accent: string;
  variants: string[];
  benefits: string[];
  stock: number;
  /** Cut-out image with a transparent background (card artwork and fallback). */
  imageUrl?: string;
  /** Path of the rotating product clip without extension, e.g. "/media/products/neck-pillow". */
  video?: string;
  /** Width divided by height of the clip's visible product area. */
  videoAspect?: number;
};

export const COLLECTION_LABEL: Record<CollectionKey, string> = {
  "sleep-recovery": "Sleep & Recovery",
  solar: "Solar & Power",
};
