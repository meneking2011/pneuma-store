import type { Product } from "./types";

/**
 * Demo catalogue shown only while Firestore has no published products.
 * Replace it from Admin; every field here maps 1:1 to a Firestore product document.
 * `video` is a path without extension: the site loads `<video>.mp4` and `<video>.webm`.
 */
export const DEMO_PRODUCTS: Product[] = [
  {
    id: "demo-neck-pillow",
    slug: "neck-pillow",
    title: "Cloud Neck Pillow",
    tagline: "Memory-foam support for travel and rest",
    description:
      "A contoured memory-foam pillow that cradles the neck and keeps the spine neutral, whether you are in the air, in the car or on the sofa.",
    collection: "sleep-recovery",
    price: 39,
    accent: "#8B5CF6",
    variants: ["Navy"],
    benefits: ["Contoured memory foam", "Soft removable cover", "Keeps the neck aligned"],
    stock: 50,
    imageUrl: "/media/products/neck-pillow-poster.png",
    video: "/media/products/neck-pillow",
    videoAspect: 1,
  },
  {
    id: "demo-solar-power-bank",
    slug: "solar-power-bank",
    title: "Solar Power Bank",
    tagline: "Sun-charged power wherever you go",
    description: "A rugged power bank with a solar panel for topping up phones and small devices off-grid.",
    collection: "solar",
    price: 49,
    accent: "#22D3EE",
    variants: ["Black"],
    benefits: ["Solar top-up", "Dual USB output", "Built-in torch"],
    stock: 50,
    imageUrl: "/media/products/solar-power-bank-poster.png",
    video: "/media/products/solar-power-bank",
    videoAspect: 1.7793,
  },
  {
    id: "demo-solar-lantern",
    slug: "solar-lantern",
    title: "Solar Lantern",
    tagline: "Warm light that charges itself",
    description: "A portable lantern that charges in daylight and gives hours of soft light after dark.",
    collection: "solar",
    price: 29,
    accent: "#FDBA74",
    variants: ["Black"],
    benefits: ["Daylight charging", "Adjustable brightness", "Weather resistant"],
    stock: 50,
    imageUrl: "/media/products/solar-lantern-poster.png",
    video: "/media/products/solar-lantern",
    videoAspect: 0.7241,
  },
  {
    id: "demo-solar-fan",
    slug: "solar-fan",
    title: "Solar Fan",
    tagline: "Cool air, powered by the sun",
    description: "A compact rechargeable fan with a solar panel, built for hot days and power cuts alike.",
    collection: "solar",
    price: 45,
    accent: "#2563EB",
    variants: ["White"],
    benefits: ["Solar and USB charging", "Quiet motor", "Several speeds"],
    stock: 50,
    imageUrl: "/media/products/solar-fan-poster.png",
    video: "/media/products/solar-fan",
    videoAspect: 0.4834,
  },
];
