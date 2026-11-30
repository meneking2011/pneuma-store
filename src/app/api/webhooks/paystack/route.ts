import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { hasFirestore } from "@/lib/server/firestore";
import { markOrderPaid, secret } from "@/lib/server/payments";

/**
 * Paystack → this route marks the order as paid.
 * In the Paystack Dashboard → Settings → API Keys & Webhooks, set the webhook URL to
 * https://YOUR-SITE/api/webhooks/paystack . Paystack signs with your secret key, so no extra secret is needed.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const key = await secret("paystack");
  if (!key || !hasFirestore()) return NextResponse.json({ error: "Not configured" }, { status: 503 });

  const signature = req.headers.get("x-paystack-signature") ?? "";
  const expected = crypto.createHmac("sha512", key).update(raw).digest("hex");
  if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  const event = JSON.parse(raw) as { event?: string; data?: { reference?: string; status?: string } };
  if (event.event === "charge.success" && event.data?.status === "success" && event.data.reference) {
    await markOrderPaid(event.data.reference, "Payment confirmed (Paystack)");
  }
  return NextResponse.json({ received: true });
}
