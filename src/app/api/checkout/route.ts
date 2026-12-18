import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createDocument, getDocument, hasFirestore } from "@/lib/server/firestore";
import { verifyIdToken } from "@/lib/server/google";
import { secret, toMinor } from "@/lib/server/payments";
import { deliveryCost, normalizeFreeDelivery } from "@/lib/catalog/delivery";
import { sendOrderEmail } from "@/lib/server/email";
import { DEFAULT_PAYMENTS, DEFAULT_SETTINGS, type PaymentsConfig, type StoreSettings } from "@/lib/catalog/live";
import { IMPORTED_FEATURED_PRODUCTS, IMPORTED_SOLAR_PRODUCTS } from "@/lib/catalog/demo";
import { addressError, emailError, firstError, nameError, normalizePhone, phoneError, placeError, postcodeError } from "@/lib/validate";
import { convert } from "@/lib/server/rates";
import { createPendingReferral, getAffiliateConfig, lookupCode, normCode } from "@/lib/server/affiliate";

/**
 * Creates an order and a payment session.
 *  - Prices are read from Firestore HERE. The browser only sends product ids, options and quantities.
 *  - stripe / card  -> Stripe Checkout (hosted page, card details never touch this site)
 *  - paystack       -> Paystack hosted page
 *  - bank           -> order is saved as pending; the customer sees your bank details
 * Needs FIREBASE_SERVICE_ACCOUNT (and the provider's secret key). Returns { url, number }.
 */
type InItem = { productId?: unknown; variant?: unknown; qty?: unknown };
type Line = { productId: string; title: string; imageUrl?: string; qty: number; price: number; variant: string };

const text = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
/** Shoppers only ever see a calm message; the real reason goes to the server log (Vercel → Logs). */
const unavailable = (what: string, detail: unknown, status = 502) => {
  console.error(`[checkout] ${what}:`, detail);
  return fail(`${what} is unavailable right now. Please try another payment method, or contact us for assistance.`, status);
};

export async function POST(req: Request) {
  if (!hasFirestore()) return unavailable("Checkout", "Firebase service account missing", 503);

  let body: { method?: unknown; items?: unknown; customer?: unknown; idToken?: unknown; refCode?: unknown };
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
  const problem = firstError(
    nameError(customer.name),
    emailError(customer.email),
    phoneError(customer.phone),
    addressError(customer.address),
    placeError(customer.city, "city"),
    placeError(customer.region, "state / region", false),
    postcodeError(customer.postcode),
    placeError(customer.country, "country"),
  );
  if (problem) return fail(problem);
  customer.phone = normalizePhone(customer.phone);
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
    const importedSolar = IMPORTED_SOLAR_PRODUCTS.find((product) => product.id === productId);
    if (doc && importedSolar) {
      doc = {
        ...doc,
        title: importedSolar.title,
        price: importedSolar.price,
        imageUrl: doc.imageUrl ?? importedSolar.imageUrl,
        stock: doc.stock ?? importedSolar.stock,
      };
    }
    if (!doc) {
      // Bundled starter products that were not removed by the owner can be bought even before the first Publish.
      const live = (await getDocument("site_content/live").catch(() => null)) ?? {};
      const removed = Array.isArray(live.removedProducts) ? (live.removedProducts as unknown[]) : [];
      const bundled = removed.includes(productId) ? undefined : IMPORTED_FEATURED_PRODUCTS.find((p) => p.id === productId);
      if (bundled) doc = { title: bundled.title, price: bundled.price, imageUrl: bundled.imageUrl, stock: bundled.stock };
    }
    if (!doc || typeof doc.price !== "number") return fail("A product in your bag is no longer available.");
    if (typeof doc.stock === "number" && doc.stock < qty) return fail(`Sorry, only ${doc.stock} of "${String(doc.title)}" left.`);
    lines.push({ productId, title: String(doc.title ?? "Product"), imageUrl: typeof doc.imageUrl === "string" ? doc.imageUrl : undefined, qty, price: doc.price, variant: text(it.variant, 80) });
  }

  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const delivery = deliveryCost(normalizeFreeDelivery(settings.freeDelivery), settings.deliveryFee, lines);
  let total = Math.round((subtotal + delivery) * 100) / 100;

  const enabled = (id: string) => payments.methods.find((m) => m.id === id)?.enabled === true;
  const user = await verifyIdToken(typeof body.idToken === "string" ? body.idToken : undefined);

  // Referral code: verified here, never trusted from the browser.
  let discount = 0;
  let discountPct = 0;
  let ref: { uid: string; name: string; code: string } | null = null;
  const refCode = normCode(body.refCode);
  if (refCode) {
    const cfg = await getAffiliateConfig();
    const found = cfg.enabled ? await lookupCode(refCode) : null;
    if (!found) return fail("That referral code is not valid. Check it, or clear the box to continue without one.");
    // Affiliates may use their own code when they buy: they get the buyer discount and the sale counts for them too.
    ref = { ...found, code: refCode };
    discountPct = cfg.buyerDiscount;
    discount = Math.round(subtotal * discountPct) / 100;
    total = Math.round((subtotal - discount + delivery) * 100) / 100;
  }
  const factor = subtotal > 0 ? (subtotal - discount) / subtotal : 1;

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

  // Which provider handles this payment?
  let provider: "stripe" | "paystack" | "" = "";
  if (method === "stripe") provider = "stripe";
  else if (method === "paystack") provider = "paystack";
  else if (method === "card") {
    const pref = payments.cardProcessor ?? "auto";
    if (pref === "stripe" || pref === "paystack") provider = pref;
    else provider = (await secret("stripe")) ? "stripe" : "paystack";
  }

  if (provider && !enabled(method)) return fail("That payment method is not available.");

  if (provider === "stripe") {
    const key = await secret("stripe");
    if (!key) return unavailable(method === "card" ? "Card payment" : "Stripe", "Stripe secret key missing", 503);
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
    lines.forEach((l, i) => add(i, l.variant ? `${l.title} (${l.variant})` : l.title, Math.round(l.price * factor * 100) / 100, l.qty, abs(l.imageUrl)));
    if (delivery > 0) add(lines.length, "Delivery", delivery, 1);
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: form,
    });
    const data = (await res.json()) as { url?: string; id?: string; error?: { message?: string } };
    if (!res.ok || !data.url) return unavailable(method === "card" ? "Card payment" : "Stripe", data.error?.message ?? res.status);
    url = data.url;
    methodLabel = method === "card" ? "Card (Stripe)" : "Stripe";
    extra.stripeSessionId = data.id;
  } else if (provider === "paystack") {
    const label = method === "card" ? "Card payment" : "Paystack";
    const key = await secret("paystack");
    if (!key) return unavailable(label, "Paystack secret key missing", 503);
    // Paystack only charges in currencies your account supports (often NGN), so convert from the store currency.
    const chargeCurrency = (payments.paystackCurrency || "NGN").toUpperCase();
    const chargeAmount = await convert(total, currency, chargeCurrency);
    const res = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ email: customer.email, amount: toMinor(chargeAmount, chargeCurrency), currency: chargeCurrency, reference: orderId, callback_url: successUrl, metadata: { orderId, number } }),
    });
    const data = (await res.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string } };
    if (!res.ok || !data.data?.authorization_url) return unavailable(label, data.message ?? res.status);
    url = data.data.authorization_url;
    methodLabel = method === "card" ? "Card (Paystack)" : "Paystack";
    extra.paystackReference = orderId;
    extra.chargedAmount = chargeAmount;
    extra.chargedCurrency = chargeCurrency;
  } else if (method === "bank") {
    if (!payments.bank.enabled) return fail("That payment method is not available.");
    url = `${successUrl}&bank=1`;
    methodLabel = "Bank transfer";
  } else if (method === "paypal") {
    return unavailable("PayPal", "not built", 501);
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
    discount,
    discountPct,
    refCode: ref?.code ?? null,
    delivery,
    currency,
    method: methodLabel,
    status: "pending",
    trackingStage: "placed",
    history: [{ at: Date.now(), label: "Order placed" }],
    ...extra,
  });

  if (ref) {
    try {
      await createPendingReferral({ orderId, uid: ref.uid, code: ref.code, name: ref.name, sellPrice: subtotal - discount, currency });
    } catch (e) {
      console.error("[checkout] referral not recorded:", e);
    }
  }

  if (method === "bank") {
    const storeName = settings.storeName || "Pneuma";
    const order = await getDocument(`orders/${orderId}`).catch(() => null);
    if (order) await sendOrderEmail(order, "received", storeName, payments.bank as unknown as Record<string, unknown>);
  }

  return NextResponse.json({ url, number, trackingId });
}
