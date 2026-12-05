import { NextResponse } from "next/server";
import { getDocument, hasFirestore, incrementFields, updateDocument } from "@/lib/server/firestore";
import { isOwner } from "@/lib/server/admin";

export const dynamic = "force-dynamic";

/** Owner-only. Marks the chosen referrals as paid (with payout date and method) and updates each affiliate's total paid. */
export async function POST(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ error: "Not connected." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { idToken?: string; referralIds?: unknown; payoutMethod?: unknown; payoutDate?: unknown };
  if (!(await isOwner(body.idToken))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  const ids = Array.isArray(body.referralIds) ? (body.referralIds as unknown[]).filter((x): x is string => typeof x === "string").slice(0, 300) : [];
  const method = typeof body.payoutMethod === "string" ? body.payoutMethod.slice(0, 60) : "Bank transfer";
  const date = typeof body.payoutDate === "string" && body.payoutDate ? body.payoutDate.slice(0, 10) : new Date().toISOString().slice(0, 10);
  let done = 0;
  const perAffiliate = new Map<string, number>();
  for (const id of ids) {
    const r = await getDocument(`referrals/${id}`).catch(() => null);
    if (!r || r.status !== "unpaid") continue;
    await updateDocument(`referrals/${id}`, { status: "paid", paidAt: Date.now(), payoutDate: date, payoutMethod: method });
    const uid = String(r.affiliateUid);
    perAffiliate.set(uid, (perAffiliate.get(uid) ?? 0) + Number(r.commission || 0));
    done++;
  }
  for (const [uid, amt] of perAffiliate) await incrementFields(`affiliates/${uid}`, { totalPaid: Math.round(amt * 100) / 100 });
  return NextResponse.json({ ok: true, done });
}
