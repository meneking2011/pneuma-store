/** A category slug. Categories are created in the Control Center, so this is any string. */
export type CollectionKey = string;

/** Storefront product. Real products come from Firestore `products` (status "published"). */
export type Product = {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  /** Category slug, see `Category`. */
  collection: CollectionKey;
  /** One price in the store currency (see settings.ts). */
  price: number;
  accent: string;
  variants: string[];
  benefits: string[];
  stock: number;
  /** Cut-out image with a transparent background (card artwork and fallback). */
  imageUrl?: string;
  /** Bundled clip path without extension, e.g. "/media/products/neck-pillow" (prefers .webm, with .mp4 fallback). */
  video?: string;
  /** Uploaded clip, a full URL with extension. Wins over `video`. */
  videoUrl?: string;
  /**
   * "matte": colour on the left half and a matte on the right half (our cut-out clips).
   * "key": an ordinary clip on a plain background; the background is removed automatically.
   */
  videoMode?: "matte" | "key";
  /** Width divided by height of the visible product (not of the side-by-side file). */
  videoAspect?: number;
  /** Optional sale % just for this product (beats the store-wide sale). Shown as a struck-through old price. */
  discountPercent?: number;
  /** Hidden products stay in the Control Center but are not shown in the shop. */
  hidden?: boolean;
};

export type Category = { slug: string; name: string };

export const DEFAULT_CATEGORIES: Category[] = [
  { slug: "sleep-recovery", name: "Sleep & Recovery" },
  { slug: "solar", name: "Solar & Power" },
];

export function categoryName(categories: Category[], slug: string): string {
  return categories.find((c) => c.slug === slug)?.name ?? slug.replace(/-/g, " ");
}

/** Does this product have anything to show in the hero? */
export const hasHeroMedia = (p: Product) => Boolean(p.video || p.videoUrl || p.imageUrl);
