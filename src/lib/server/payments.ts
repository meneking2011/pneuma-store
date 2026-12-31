import { consumeTenDayPromoSpot, getDocument, updateDocument } from "./firestore";
import { sendOrderEmail } from "./email";
import { settleReferral } from "./affiliate";

/** Payment secrets: a Vercel environment variable wins; otherwise the key saved in the Control Center (cc_private/payments). */
const ENV: Record<string, string> = {
  stripe: "STRIPE_SECRET_KEY",
  stripe_webhook: "STRIPE_WEBHOOK_SECRET",
  paystack: "PAYSTACK_SECRET_KEY",
};

export async function secret(name: "stripe" | "stripe_webhook" | "paystack"): Promise<string | null> {
  const fromEnv = process.env[ENV[name]];
  if (fromEnv) return fromEnv.trim();
  try {
    const doc = await getDocument("cc_private/payments");
    const secrets = (doc?.secrets ?? {}) as Record<string, unknown>;
    const v = secrets[name];
    return typeof v === "string" && v.trim() ? v.trim() : null;
  } catch {
    return null;
  }
}

const ZERO_DECIMAL = new Set(["BIF", "CLP", "DJF", "GNF", "JPY", "KMF", "KRW", "MGA", "PYG", "RWF", "UGX", "VND", "VUV", "XAF", "XOF", "XPF"]);

/** Amount in the smallest currency unit (cents, kobo, pence…). */
export const toMinor = (amount: number, currency: string) => Math.round(ZERO_DECIMAL.has(currency.toUpperCase()) ? amount : amount * 100);

export async function storeNameAndBank(): Promise<{ storeName: string; bank?: Record<string, unknown> }> {
  const live = (await getDocument("site_content/live").catch(() => null)) ?? {};
  const settings = (live.settings ?? {}) as Record<string, unknown>;
  const payments = (live.payments ?? {}) as Record<string, unknown>;
  return { storeName: typeof settings.storeName === "string" && settings.storeName ? settings.storeName : "Pneuma", bank: payments.bank as Record<string, unknown> | undefined };
}

/** Marks an order paid (once) and emails the customer the receipt with Order ID and Tracking ID. */
export async function markOrderPaid(orderId: string, note: string): Promise<boolean> {
  const order = await getDocument(`orders/${orderId}`);
  if (!order) return false;
  if (order.status !== "paid" && order.status !== "fulfilled") {
    await consumeTenDayPromoSpot(orderId);
  }
  const history = Array.isArray(order.history) ? (order.history as unknown[]) : [];
  if (order.status !== "paid" && order.status !== "fulfilled") {
    await updateDocument(`orders/${orderId}`, { status: "paid", history: [...history, { at: Date.now(), label: note }] });
  }
  await settleReferral(orderId).catch((e) => console.error("[affiliate] settle failed:", e));
  if (!order.paidEmailSent) {
    const { storeName } = await storeNameAndBank();
    const sent = await sendOrderEmail(order, "paid", storeName);
    if (sent) await updateDocument(`orders/${orderId}`, { paidEmailSent: true });
  }
  return true;
}
