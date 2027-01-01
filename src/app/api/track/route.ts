import { NextResponse } from "next/server";
import { saveBatch } from "@/lib/analytics/save";

/**
 * Receives batches of page views and clicks from the storefront and stores one Firestore document per batch.
 * The IP address and country are read here, on the server. No secrets are needed.
 */
type InEvent = { t?: unknown; type?: unknown; path?: unknown; label?: unknown };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(req: Request) {
  let body: { deviceId?: unknown; events?: unknown; sentAt?: unknown; info?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const events = (Array.isArray(body?.events) ? (body.events as InEvent[]) : []).slice(0, 50);
  if (events.length === 0) return new NextResponse(null, { status: 204 });

  // Use the server's clock, so a phone with the wrong time cannot put visits on the wrong day.
  const now = Date.now();
  const sentAt = typeof body.sentAt === "number" ? body.sentAt : 0;
  const clean = events.map((e) => {
    const age = sentAt && typeof e.t === "number" ? sentAt - e.t : 0;
    return {
      t: Math.round(now - Math.min(Math.max(age || 0, 0), 3_600_000)),
      type: e.type === "click" ? ("click" as const) : ("visit" as const),
      path: str(e.path, 120),
      label: str(e.label, 60),
    };
  });

  const ua = str(req.headers.get("user-agent"), 300).replaceAll(" ||", " ");
  const info = str(body.info, 180);
  const ok = await saveBatch(req.headers, str(body.deviceId, 64), info ? `${ua} ||${info}` : ua, clean);
  return new NextResponse(null, { status: ok ? 204 : 202 });
}
