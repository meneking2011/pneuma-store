import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hasFirestore } from "@/lib/server/firestore";
import { markOrderPaid, secret } from "@/lib/server/payments";

/**
 * Stripe → this route marks the order as paid.
 * In Stripe Dashboard → Developers → Webhooks, add endpoint  https://YOUR-SITE/api/webhooks/stripe
 * for the event  checkout.session.completed  (and checkout.session.async_payment_succeeded),
 * then copy its "Signing secret" (whsec_…) into the Control Center → Payments (or STRIPE_WEBHOOK_SECRET in Vercel).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const whsec = await secret("stripe_webhook");
  if (!whsec || !hasFirestore()) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const header = req.headers.get("stripe-signature") ?? "";
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts.t;
  const signatures = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || signatures.length === 0 || Math.abs(Date.now() / 1000 - Number(t)) > 300) return NextResponse.json({ error: "Bad signature" }, { status: 400 });

  const expected = crypto.createHmac("sha256", whsec).update(`${t}.${raw}`).digest("hex");
  const ok = signatures.some((s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
  if (!ok) return NextResponse.json({ error: "Bad signature" }, { status: 400 });

  const event = JSON.parse(raw) as { type?: string; data?: { object?: { payment_status?: string; client_reference_id?: string; metadata?: { orderId?: string } } } };
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const obj = event.data?.object;
    const orderId = obj?.metadata?.orderId || obj?.client_reference_id;
    if (orderId && (obj?.payment_status === "paid" || event.type === "checkout.session.async_payment_succeeded")) {
      await markOrderPaid(orderId, "Payment confirmed (Stripe)");
    }
  }
  return NextResponse.json({ received: true });
}
