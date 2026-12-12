import { DEFAULT_FREE_DELIVERY, type FreeDelivery } from "./delivery";
import { DEFAULT_CATEGORIES, type Category } from "./types";

/** Everything the Control Center publishes to the storefront besides products. Stored at Firestore `site_content/live`. */

export type Promo = {
  id: string;
  message: string;
  link?: string;
  active: boolean;
  /** Fixed end time (ISO). Used when `loop` is off. */
  countdownTo?: string;
  /** Repeat the countdown: it restarts every `loopHours` hours, counting from `loopStart`. */
  loop: boolean;
  loopHours: number;
  loopStart?: string;
  /** Who sees it: everyone (top banner) or only affiliates (their dashboard). Missing = everyone. */
  audience?: "all" | "affiliates";
  /** Optional sale % for the whole store while this message is active (shows struck-through "was" prices). */
  discountPct?: number;
};

export type PaymentMethodCfg = {
  id: "card" | "stripe" | "paystack" | "paypal";
  label: string;
  enabled: boolean;
  instructions: string;
  /** Public identifier only (e.g. a publishable key). Secret keys never go here. */
  publicKey: string;
};

export type BankTransfer = {
  enabled: boolean;
  bankName: string;
  accountName: string;
  accountNumber: string;
  routingOrSort: string;
  swiftOrIban: string;
  instructions: string;
};

export type PaymentsConfig = {
  methods: PaymentMethodCfg[];
  bank: BankTransfer;
  cardNetworks: string[];
  /** Who handles the "Credit / debit card" option: auto = Stripe if its key exists, otherwise Paystack. */
  cardProcessor?: "auto" | "stripe" | "paystack";
  /** Currency Paystack charges in (your Paystack account must support it). Prices are converted from the store currency. */
  paystackCurrency?: string;
};

export type StoreSettings = {
  storeName: string;
  currency: string;
  deliveryFee: number;
  freeDelivery: FreeDelivery;
};

export type Review = { id: string; name: string; rating: number; body: string };

export type LiveContent = {
  categories: Category[];
  promos: Promo[];
  payments: PaymentsConfig;
  settings: StoreSettings;
  reviews: Review[];
  /** Ids of bundled starter products the owner deleted, so they are not shown again. */
  removedProducts?: string[];
  publishedAt?: number;
};

export const DEFAULT_PAYMENTS: PaymentsConfig = {
  methods: [
    { id: "card", label: "Credit / debit card", enabled: true, instructions: "Pay with a Visa, Mastercard or Verve card on the provider\u2019s secure page.", publicKey: "" },
    { id: "stripe", label: "Stripe", enabled: true, instructions: "Pay with Stripe, including Apple Pay and Google Pay.", publicKey: "" },
    { id: "paystack", label: "Paystack", enabled: true, instructions: "Pay with Paystack: card, bank or transfer.", publicKey: "" },
    { id: "paypal", label: "PayPal", enabled: true, instructions: "Pay from your PayPal balance or linked account.", publicKey: "" },
  ],
  bank: {
    enabled: false,
    bankName: "",
    accountName: "",
    accountNumber: "",
    routingOrSort: "",
    swiftOrIban: "",
    instructions: "Transfer the exact total and use your order number as the reference. We confirm by email.",
  },
  cardNetworks: ["Visa", "Mastercard", "Verve", "American Express", "Other"],
  cardProcessor: "auto",
  paystackCurrency: "NGN",
};

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Pneuma",
  currency: process.env.NEXT_PUBLIC_STORE_CURRENCY || "USD",
  deliveryFee: Number(process.env.NEXT_PUBLIC_DELIVERY_FEE) || 8,
  freeDelivery: DEFAULT_FREE_DELIVERY,
};

/** Shown in the immersive section until real reviews are published.  */
export const DEMO_REVIEWS: Review[] = [
  { id: "demo-r1", name: "Amara O.", rating: 5, body: "I stopped waking up with a stiff neck within a week. The support is firm but soft." },
  { id: "demo-r2", name: "Daniel K.", rating: 5, body: "The solar lantern kept the lights on all evening and charged by midday. Brilliant." },
  { id: "demo-r3", name: "Sofia M.", rating: 4, body: "Beautiful quality and it arrived fast. The fan is quiet and surprisingly strong." },
];

export const DEFAULT_LIVE: LiveContent = {
  categories: DEFAULT_CATEGORIES,
  promos: [],
  payments: DEFAULT_PAYMENTS,
  settings: DEFAULT_SETTINGS,
  reviews: [],
};

/** Milliseconds left for a promo, or null when it has no countdown. 0 means expired. */
export function remainingMs(p: Promo, now: number): number | null {
  if (p.loop && p.loopHours > 0) {
    const parsed = Date.parse(p.loopStart || p.countdownTo || "");
    const start = Number.isFinite(parsed) ? parsed : 0;
    const period = p.loopHours * 3_600_000;
    const elapsed = (((now - start) % period) + period) % period;
    return period - elapsed;
  }
  if (p.countdownTo) {
    const end = Date.parse(p.countdownTo);
    if (Number.isFinite(end)) return Math.max(0, end - now);
  }
  return null;
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d > 0 ? `${d}d ` : ""}${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** The store-wide sale % from active, unexpired "everyone" messages (the biggest one wins). 0 = none. */
export function activeDiscountPct(promos: Promo[], now: number): number {
  let best = 0;
  for (const p of promos) {
    if (!p.active || (p.audience ?? "all") !== "all") continue;
    const pct = Number(p.discountPct) || 0;
    if (pct <= 0) continue;
    const left = remainingMs(p, now);
    if (left !== null && left <= 0) continue;
    best = Math.max(best, Math.min(90, pct));
  }
  return best;
}

/** The percent shown for one product: its own discount if set, otherwise the store-wide sale. */
export const productDiscountPct = (own: number | undefined, promos: Promo[], now: number) => {
  const mine = Number(own) || 0;
  return mine > 0 ? Math.min(90, mine) : activeDiscountPct(promos, now);
};

/** "Was" price shown struck through: the real price raised by the discount %. The real price is what is charged. */
export const wasPrice = (price: number, pct: number) => Math.round(price * (1 + pct / 100) * 100) / 100;
