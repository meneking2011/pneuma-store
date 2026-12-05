import type { Category, Product } from "../catalog/types";
import type { AffiliateConfig } from "../affiliate/config";
import type { PaymentsConfig, Promo, Review, StoreSettings } from "../catalog/live";

/** Everything the Control Center edits. Saved as a draft; "Publish" copies it to the live site. */
export type Draft = {
  products: Product[];
  categories: Category[];
  promos: Promo[];
  payments: PaymentsConfig;
  settings: StoreSettings;
  reviews: Review[];
  affiliate: AffiliateConfig;
};

/** Admin-only data. Never published to the storefront. */
export type Privates = {
  /** Where each product was found, so you can order it from the supplier when a customer pays. */
  sources: Record<string, { sourceUrl: string; note: string }>;
  /** Payment secret keys (Stripe/Paystack/PayPal). Stored admin-only; your payment server reads them. */
  secrets: Record<string, string>;
};

export type OrderStatus = "pending" | "paid" | "fulfilled" | "cancelled";

export type TrackingStage = "placed" | "processing" | "shipped" | "out_for_delivery" | "delivered";
export const TRACKING_STAGES: { id: TrackingStage; label: string }[] = [
  { id: "placed", label: "Order placed" },
  { id: "processing", label: "Preparing your order" },
  { id: "shipped", label: "Shipped" },
  { id: "out_for_delivery", label: "Out for delivery" },
  { id: "delivered", label: "Delivered" },
];

export type OrderItem = { productId: string; title: string; imageUrl?: string; qty: number; price: number; variant?: string };
export type OrderCustomer = { name?: string; email?: string; phone?: string; address?: string; city?: string; region?: string; postcode?: string; country?: string };

export type AdminOrder = {
  id: string;
  userId?: string | null;
  items?: OrderItem[];
  customer?: OrderCustomer;
  currency?: string;
  trackingStage?: TrackingStage;
  trackingNumber?: string;
  trackingUrl?: string;
  history?: { at: number; label: string }[];
  number: string;
  trackingId?: string;
  createdAt: number;
  customerName: string;
  email: string;
  productId: string;
  productTitle: string;
  imageUrl?: string;
  amount: number;
  method: string;
  status: OrderStatus;
};

export const ORDER_STATUSES: OrderStatus[] = ["pending", "paid", "fulfilled", "cancelled"];

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const newId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;
