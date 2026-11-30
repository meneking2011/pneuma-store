import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createDocument, getDocument, hasFirestore } from "@/lib/server/firestore";
import { verifyIdToken } from "@/lib/server/google";
import { secret, toMinor } from "@/lib/server/payments";
import { deliveryCost, normalizeFreeDelivery } from "@/lib/catalog/delivery";
import { sendOrderEmail } from "@/lib/server/email";
import { DEFAULT_PAYMENTS, DEFAULT_SETTINGS, type PaymentsConfig, type StoreSettings } from "@/lib/catalog/live";
import { DEMO_PRODUCTS } from "@/lib/catalog/demo";

/**
 * Creates an order and a payment session.
 *  - Prices are read from Firestore HERE. The browser only sends product ids, options and quantities.
 *  - stripe / card  -> Stripe Checkout (hosted page, card details never touch this site)
 *  - paystack       -> Paystack hosted page
 *  - bank           -> order is saved as pending; the customer sees your bank details
 * Needs FIREBASE_SERVICE_ACCOUNT (and the provider's secret key). Returns { url, number }.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type InItem = { productId?: unknown; variant?: unknown; qty?: unknown };
type Line = { productId: string; title: string; imageUrl?: string; qty: number; price: number; variant: string };

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  if (!hasFirestore()) return fail("Checkout is not connected yet. The site owner needs to finish the Firebase setup.", 503);

  let body: { method?: unknown; items?: unknown; customer?: unknown; idToken?: unknown };
  try {
    body = await req.json();
  } catch {
    return fail("Bad request.");
  }

  const method = text(body.method, 20);
  const c = (body.customer ?? {}) as Record<string, unknown>;
  const customer = {
    name: text(c.name, 120),
    email: text(c.email, 160),
    phone: text(c.phone, 40),
    address: text(c.address, 240),
    city: text(c.city, 100),
    region: text(c.region, 100),
    postcode: text(c.postcode, 30),
    country: text(c.country, 80),
  };
  if (!customer.name || !/^\S+@\S+\.\S+$/.test(customer.email) || !customer.address || !customer.city || !customer.country) {
    return fail("Please fill in your name, email and delivery address.");
  }
  const rawItems = Array.isArray(body.items) ? (body.items as InItem[]).slice(0, 30) : [];
  if (rawItems.length === 0) return fail("Your bag is empty.");

  // Live settings and payment options published from the Control Center.
  const live = (await getDocument("site_content/live").catch(() => null)) ?? {};
  const settings: StoreSettings = { ...DEFAULT_SETTINGS, ...((live.settings as Partial<StoreSettings>) ?? {}) };
  const payments: PaymentsConfig = { ...DEFAULT_PAYMENTS, ...((live.payments as Partial<PaymentsConfig>) ?? {}) };
  const currency = (settings.currency || "USD").toUpperCase();

  // Re-price every line from the database.
  const lines: Line[] = [];
  for (const it of rawItems) {
    const productId = text(it.productId, 120);
    const qty = Math.floor(Number(it.qty));
    if (!productId || !(qty >= 1 && qty <= 99)) return fail("One of the items in your bag is not valid.");
    let doc = await getDocument(`products/${productId}`).catch(() => null);
    if (doc && doc.status !== "published") doc = null;
    if (!doc) {
      const demo = DEMO_PRODUCTS.find((p) => p.id === productId);
      if (demo) doc = { title: demo.title, price: demo.price, imageUrl: demo.imageUrl, stock: demo.stock };
    }
    if (!doc || typeof doc.price !== "number") return fail("A product in your bag is no longer available.");
    if (typeof doc.stock === "number" && doc.stock < qty) return fail(`Sorry, only ${doc.stock} of "${String(doc.title)}" left.`);
    lines.push({ productId, title: String(doc.title ?? "Product"), imageUrl: typeof doc.imageUrl === "string" ? doc.imageUrl : undefined, qty, price: doc.price, variant: text(it.variant, 80) });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const delivery = deliveryCost(normalizeFreeDelivery(settings.freeDelivery), settings.deliveryFee, lines);
  const total = Math.round((subtotal + delivery) * 100) / 100;

  const enabled = (id: string) => payments.methods.find((m) => m.id === id)?.enabled === true;
  const user = await verifyIdToken(typeof body.idToken === "string" ? body.idToken : undefined);

  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || (host ? `${req.headers.get("x-forwarded-proto") || "https"}://${host}` : "")).replace(/\/$/, "");

  // The order number doubles as the document id, so "find my order" is a direct lookup.
  const number = `PN-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
  const orderId = number;
  const trackingId = `TRK-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
  const successUrl = `${origin}/checkout/success?order=${number}&t=${trackingId}`;
  const abs = (u?: string) => (u ? (/^https?:\/\//.test(u) ? u : `${origin}${u.startsWith("/") ? "" : "/"}${u}`) : undefined);

  let url = "";
  let methodLabel = "";
  const extra: Record<string, unknown> = {};

  if (method === "stripe" || method === "card") {
    if (!enabled(method)) return fail("That payment method is not available.");
    const key = await secret("stripe");
    if (!key) return fail("Stripe is not connected yet. The site owner needs to add the Stripe secret key.", 503);
    const form = new URLSearchParams();
    form.set("mode", "payment");
    form.set("success_url", successUrl);
    form.set("cancel_url", `${origin}/checkout`);
    form.set("client_reference_id", orderId);
    form.set("customer_email", customer.email);
    form.set("metadata[orderId]", orderId);
    form.set("metadata[number]", number);
    const add = (i: number, name: string, unit: number, qty: number, image?: string) => {
      form.set(`line_items[${i}][quantity]`, String(qty));
      form.set(`line_items[${i}][price_data][currency]`, currency.toLowerCase());
      form.set(`line_items[${i}][price_data][unit_amount]`, String(toMinor(unit, currency)));
      form.set(`line_items[${i}][price_data][product_data][name]`, name);
      if (image) form.set(`line_items[${i}][price_data][product_data][images][0]`, image);
    };
    lines.forEach((l, i) => add(i, l.variant ? `${l.title} (${l.variant})` : l.title, l.price, l.qty, abs(l.imageUrl)));
    if (delivery > 0) add(lines.length, "Delivery", delivery, 1);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const data = (await res.json()) as { url?: string; id?: string; error?: { message?: string } };
    if (!res.ok || !data.url) return fail(data.error?.message || "Stripe could not start the payment.", 502);
    url = data.url;
    methodLabel = method === "card" ? "Card (Stripe)" : "Stripe";
    extra.stripeSessionId = data.id;
  } else if (method === "paystack") {
    if (!enabled("paystack")) return fail("That payment method is not available.");
    const key = await secret("paystack");
    if (!key) return fail("Paystack is not connected yet. The site owner needs to add the Paystack secret key.", 503);
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: customer.email, amount: toMinor(total, currency), currency, reference: orderId, callback_url: successUrl, metadata: { orderId, number } }),
    });
    const data = (await res.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string } };
    if (!res.ok || !data.data?.authorization_url) return fail(data.message || "Paystack could not start the payment.", 502);
    url = data.data.authorization_url;
    methodLabel = "Paystack";
    extra.paystackReference = orderId;
  } else if (method === "bank") {
    if (!payments.bank.enabled) return fail("That payment method is not available.");
    url = `${successUrl}&bank=1`;
    methodLabel = "Bank transfer";
  } else if (method === "paypal") {
    return fail("PayPal is not connected yet. Please choose another payment method.", 501);
  } else {
    return fail("Please choose a payment method.");
  }

  const first = lines[0];
  await createDocument("orders", orderId, {
    number,
    trackingId,
    origin,
    createdAt: Date.now(),
    userId: user?.uid ?? null,
    customerName: customer.name,
    email: customer.email,
    customer,
    items: lines,
    productId: first.productId,
    productTitle: lines.length > 1 ? `${first.title} + ${lines.length - 1} more` : first.title,
    imageUrl: first.imageUrl,
    amount: total,
    subtotal,
    delivery,
    currency,
    method: methodLabel,
    status: "pending",
    trackingStage: "placed",
    history: [{ at: Date.now(), label: "Order placed" }],
    ...extra,
  });

  if (method === "bank") {
    const storeName = settings.storeName || "Pneumora";
    const order = await getDocument(`orders/${orderId}`).catch(() => null);
    if (order) await sendOrderEmail(order, "received", storeName, payments.bank as unknown as Record<string, unknown>);
  }

  return NextResponse.json({ url, number, trackingId });
}
