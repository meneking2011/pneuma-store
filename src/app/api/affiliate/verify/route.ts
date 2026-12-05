import { NextResponse } from "next/server";
import { hasFirestore } from "@/lib/server/firestore";
import { getAffiliateConfig, lookupCode, normCode } from "@/lib/server/affiliate";

export const dynamic = "force-dynamic";

/** Is this referral code real? Returns the buyer discount and the affiliate's first name only. */
export async function GET(req: Request) {
  const code = normCode(new URL(req.url).searchParams.get("code"));
  if (!hasFirestore() || !code) return NextResponse.json({ valid: false });
  const cfg = await getAffiliateConfig();
  const found = cfg.enabled ? await lookupCode(code) : null;
  if (!found) return NextResponse.json({ valid: false });
  return NextResponse.json({ valid: true, code, discount: cfg.buyerDiscount, name: found.name.split(/\s+/)[0] });
}
