import { NextResponse } from "next/server";
import { getDocument, hasFirestore } from "@/lib/server/firestore";

const INITIAL_SPOTS = 10;

export async function GET() {
  if (!hasFirestore()) {
    return NextResponse.json({ remaining: INITIAL_SPOTS }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const promo = await getDocument("promo_inventory/ten-day");
    const remaining = typeof promo?.remaining === "number" ? Math.max(0, Math.floor(promo.remaining)) : INITIAL_SPOTS;
    return NextResponse.json({ remaining }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ remaining: INITIAL_SPOTS }, { headers: { "Cache-Control": "no-store" } });
  }
}
