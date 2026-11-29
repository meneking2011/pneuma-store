import type { StoreProduct } from "../firebase/products";
import type { Product } from "./types";

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];

/** Tolerant mapping from a Firestore product document to the storefront Product. */
export function toProduct(doc: StoreProduct): Product {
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
    imageUrl: typeof doc.imageUrl === "string" ? doc.imageUrl : undefined,
    video: typeof doc.video === "string" ? doc.video : undefined,
    videoUrl: typeof doc.videoUrl === "string" && doc.videoUrl ? doc.videoUrl : undefined,
    videoMode: doc.videoMode === "key" ? "key" : doc.videoMode === "matte" ? "matte" : undefined,
    videoAspect: typeof doc.videoAspect === "number" ? doc.videoAspect : undefined,
    hidden: doc.hidden === true,
  };
}
