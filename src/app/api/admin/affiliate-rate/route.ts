import { NextResponse } from "next/server";
import { hasFirestore, updateDocument } from "@/lib/server/firestore";
import { isOwner } from "@/lib/server/admin";

export const dynamic = "force-dynamic";

/** Owner-only. Sets a personal commission % for one affiliate (null = back to the normal rules). */
export async function POST(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ error: "Not connected." }, { status: 503 });
  const body = (await req.json().catch(() => ({}))) as { idToken?: string; uid?: unknown; rate?: unknown };
  if (!(await isOwner(body.idToken))) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  if (typeof body.uid !== "string" || !body.uid) return NextResponse.json({ error: "Missing affiliate." }, { status: 400 });
  const rate = body.rate === null || body.rate === "" ? null : Number(body.rate);
  if (rate !== null && !(rate >= 0 && rate <= 90)) return NextResponse.json({ error: "Rate must be 0 to 90." }, { status: 400 });
  await updateDocument(`affiliates/${body.uid}`, { customRate: rate });
  return NextResponse.json({ ok: true });
}
