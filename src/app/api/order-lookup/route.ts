import { NextResponse } from "next/server";
import { getDocument, hasFirestore } from "@/lib/server/firestore";

export const dynamic = "force-dynamic";

const norm = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().replace(/\s+/g, " ") : "");

/**
 * Find an order without signing in (guests and members).
 * Needs the Order ID plus ONE proof: the Tracking ID, the email used at checkout, or the full name used at checkout.
 * Returns only what a customer needs to follow the order (no payment details).
 */
export async function POST(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ error: "Order lookup is unavailable right now. Please contact us for assistance." }, { status: 503 });
  let body: { order?: unknown; proof?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const number = typeof body.order === "string" ? body.order.trim().toUpperCase() : "";
  const proof = norm(body.proof);
  if (!/^PN-[0-9A-F]{6,12}$/.test(number) || proof.length < 4) {
    return NextResponse.json({ error: "Enter your Order ID and one detail from checkout." }, { status: 400 });
  }
  const order = await getDocument(`orders/${number}`).catch(() => null);
  const customer = (order?.customer ?? {}) as Record<string, unknown>;
  const ok =
    !!order &&
    (norm(order.trackingId) === proof || norm(order.email) === proof || (proof.includes(" ") && norm(customer.name) === proof));
  if (!order || !ok) return NextResponse.json({ error: "We could not find an order with those details." }, { status: 404 });

  return NextResponse.json({
    order: {
      number: order.number,
      trackingId: order.trackingId,
      createdAt: order.createdAt,
      status: order.status,
      amount: order.amount,
      currency: order.currency,
      method: order.method,
      items: order.items ?? [],
      trackingStage: order.trackingStage ?? "placed",
      trackingNumber: order.trackingNumber ?? "",
      trackingUrl: order.trackingUrl ?? "",
      history: order.history ?? [],
    },
  });
}
