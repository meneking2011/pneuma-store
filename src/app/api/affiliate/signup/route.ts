import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { createDocument, getDocument, hasFirestore } from "@/lib/server/firestore";
import { verifyIdToken } from "@/lib/server/google";
import { firstError, nameError, normalizePhone, phoneError } from "@/lib/validate";
import { getAffiliateConfig } from "@/lib/server/affiliate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** A signed-in shopper becomes an affiliate and gets a code like AMARA10. */
export async function POST(req: Request) {
  const sorry = (m = "Affiliate sign-up is unavailable right now. Please try again later, or contact us for assistance.", s = 503) => NextResponse.json({ error: m }, { status: s });
  if (!hasFirestore()) return sorry();
  let body: { idToken?: string; name?: unknown; whatsapp?: unknown };
  try {
    body = await req.json();
  } catch {
    return sorry("Bad request.", 400);
  }
  const user = await verifyIdToken(body.idToken);
  if (!user) return sorry("Please sign in first.", 401);
  const cfg = await getAffiliateConfig();
  if (!cfg.enabled) return sorry("The affiliate programme is not open right now.", 403);

  const existing = await getDocument(`affiliates/${user.uid}`).catch(() => null);
  if (existing) return NextResponse.json({ code: existing.code });

  const name = text(body.name, 80);
  const rawPhone = text(body.whatsapp, 30);
  const bad = firstError(nameError(name), phoneError(rawPhone, "WhatsApp number"));
  if (bad) return sorry(bad, 400);
  const whatsapp = normalizePhone(rawPhone);

  const letters = (name.split(/\s+/)[0] || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 6);
  const stem = letters.length >= 3 ? letters : (letters + "PNEUMA").slice(0, 5);
  for (let i = 0; i < 8; i++) {
    const code = i === 0 ? `${stem}10` : `${stem}${crypto.randomInt(11, 99)}${i > 4 ? crypto.randomInt(0, 9) : ""}`;
    try {
      await createDocument("affiliate_codes", code, { uid: user.uid, name });
    } catch {
      continue; // code already taken → try another
    }
    await createDocument("affiliates", user.uid, {
      uid: user.uid,
      code,
      name,
      email: user.email,
      whatsapp,
      createdAt: Date.now(),
      clicks: 0,
      totalSales: 0,
      totalEarned: 0,
      totalPaid: 0,
    });
    return NextResponse.json({ code });
  }
  return sorry();
}
