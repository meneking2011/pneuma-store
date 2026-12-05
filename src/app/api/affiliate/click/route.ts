import { NextResponse } from "next/server";
import { hasFirestore, incrementFields } from "@/lib/server/firestore";
import { lookupCode, normCode } from "@/lib/server/affiliate";

export const dynamic = "force-dynamic";

/** Counts one visit that arrived through an affiliate link (the browser sends at most one per code per day). */
export async function POST(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ ok: false });
  const body = (await req.json().catch(() => ({}))) as { code?: unknown };
  const found = await lookupCode(normCode(body.code));
  if (!found) return NextResponse.json({ ok: false });
  await incrementFields(`affiliates/${found.uid}`, { clicks: 1 }).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
