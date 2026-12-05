import { NextResponse } from "next/server";
import { createDocument, getDocument, hasFirestore } from "@/lib/server/firestore";
import { nameError } from "@/lib/validate";

export const dynamic = "force-dynamic";

const norm = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");

/** A customer who has PAID leaves a review. It waits in the Control Center (Reviews) until the owner approves it. */
export async function POST(req: Request) {
  const sorry = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s });
  if (!hasFirestore()) return sorry("Reviews are unavailable right now. Please try again later.", 503);
  const body = (await req.json().catch(() => ({}))) as { order?: unknown; proof?: unknown; name?: unknown; rating?: unknown; body?: unknown };
  const number = typeof body.order === "string" ? body.order.trim().toUpperCase() : "";
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 600) : "";
  const rating = Math.max(1, Math.min(5, Math.round(Number(body.rating) || 0)));
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 60) : "";
  if (!/^PN-[0-9A-F]{6,12}$/.test(number)) return sorry("We could not find that order.");
  const bad = nameError(name, "name");
  if (bad) return sorry(bad);
  if (text.length < 10) return sorry("Please write at least a short sentence (10 characters or more).");
  if (!rating) return sorry("Please choose a star rating.");
  const order = await getDocument(`orders/${number}`).catch(() => null);
  if (!order || (norm(order.trackingId) !== norm(body.proof) && norm(order.email) !== norm(body.proof))) return sorry("We could not find that order.");
  if (order.status !== "paid" && order.status !== "fulfilled") return sorry("You can review once your payment is confirmed. Please try again in a moment.");
  const existing = await getDocument(`reviews/${number}`).catch(() => null);
  if (existing) return sorry("You have already reviewed this order. Thank you!");
  try {
    await createDocument("reviews", number, { name, rating, body: text, status: "pending", orderNumber: number, createdAt: Date.now() });
  } catch (e) {
    console.error("[review] could not save:", e);
    return sorry("Reviews are unavailable right now. Please try again later.", 502);
  }
  return NextResponse.json({ ok: true });
}
