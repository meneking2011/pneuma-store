import { NextResponse } from "next/server";
import { getDocument, hasFirestore, updateDocument } from "@/lib/server/firestore";
import { verifyIdToken } from "@/lib/server/google";
import { markOrderPaid, storeNameAndBank } from "@/lib/server/payments";
import { sendOrderEmail } from "@/lib/server/email";
import { cancelReferral } from "@/lib/server/affiliate";

export const dynamic = "force-dynamic";

const OWNER = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "pneumoratech@gmail.com").trim().toLowerCase();
const STATUSES = ["pending", "paid", "fulfilled", "cancelled"];

/**
 * Owner-only. Changes an order's status from the Control Center.
 * Setting "paid" (for example after a bank transfer arrives) also sends the customer their paid email.
 * Setting a tracking stage to "shipped" sends the shipped email once.
 */
export async function POST(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ error: "Firebase is not connected." }, { status: 503 });
  let body: { idToken?: string; orderId?: string; status?: string; trackingStage?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }
  const user = await verifyIdToken(body.idToken);
  if (!user || user.email.trim().toLowerCase() !== OWNER) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const admin = await getDocument(`admins/${user.uid}`).catch(() => null);
  if (!admin) return NextResponse.json({ error: "Not allowed." }, { status: 403 });

  const id = typeof body.orderId === "string" ? body.orderId : "";
  const order = id ? await getDocument(`orders/${id}`).catch(() => null) : null;
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  if (body.status) {
    if (!STATUSES.includes(body.status)) return NextResponse.json({ error: "Bad status." }, { status: 400 });
    if (body.status === "paid") await markOrderPaid(id, "Payment confirmed");
    else await updateDocument(`orders/${id}`, { status: body.status });
    if (body.status === "cancelled") await cancelReferral(id).catch((e) => console.error("[affiliate] cancel failed:", e));
  }
  if (body.trackingStage === "shipped" && !order.shippedEmailSent) {
    const { storeName } = await storeNameAndBank();
    const fresh = (await getDocument(`orders/${id}`)) ?? order;
    const sent = await sendOrderEmail(fresh, "shipped", storeName);
    if (sent) await updateDocument(`orders/${id}`, { shippedEmailSent: true });
  }
  return NextResponse.json({ ok: true });
}
