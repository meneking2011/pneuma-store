import type { StoreProduct } from "../firebase/products";
import type { Product } from "./types";
import { DEMO_PRODUCTS } from "./demo";

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

/** Tolerant mapping from a Firestore product document to the storefront Product. */
export function toProduct(doc: StoreProduct): Product {
  // A published product that lost its media fields still shows the starter artwork if it is one of the starter products.
  const base = DEMO_PRODUCTS.find((p) => p.id === doc.id || p.slug === doc.slug);
  return {
    id: doc.id,
    slug: typeof doc.slug === "string" && doc.slug ? doc.slug : doc.id,
    title: doc.title,
    tagline: typeof doc.tagline === "string" ? doc.tagline : "",
    description: typeof doc.description === "string" ? doc.description : "",
    collection: typeof doc.collection === "string" && doc.collection ? doc.collection : "sleep-recovery",
    price: Number(doc.price) || 0,
    accent: typeof doc.accent === "string" ? doc.accent : "#22D3EE",
    variants: strings(doc.variants),
    benefits: strings(doc.benefits),
    stock: Number(doc.stock ?? 0) || 0,
    imageUrl: typeof doc.imageUrl === "string" && doc.imageUrl ? doc.imageUrl : base?.imageUrl,
    video: typeof doc.video === "string" && doc.video ? doc.video : base?.video,
    videoUrl: typeof doc.videoUrl === "string" && doc.videoUrl ? doc.videoUrl : undefined,
    videoMode: doc.videoMode === "key" ? "key" : doc.videoMode === "matte" ? "matte" : undefined,
    videoAspect: typeof doc.videoAspect === "number" ? doc.videoAspect : base?.videoAspect,
    discountPercent: typeof doc.discountPercent === "number" && doc.discountPercent > 0 ? Math.min(90, doc.discountPercent) : undefined,
    hidden: doc.hidden === true,
  };
}
