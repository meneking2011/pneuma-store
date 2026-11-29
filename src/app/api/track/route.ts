import { NextResponse } from "next/server";

/**
 * Receives batches of page views and clicks from the storefront and stores one Firestore document per batch.
 * The visitor's IP address is read here, on the server, from the request headers.
 * It writes through the Firestore REST API with the public web key; the security rules allow `create` only,
 * with a strict shape (see firestore.rules, `analytics_batches`). No secrets are needed.
 */
export const runtime = "nodejs";

const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

type InEvent = { t?: unknown; type?: unknown; path?: unknown; label?: unknown };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function POST(req: Request) {
  if (!PROJECT || !KEY) return new NextResponse(null, { status: 204 }); // not configured: ignore silently

  let body: { deviceId?: unknown; events?: unknown };
  try {
    body = JSON.parse(await req.text());
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const events = (Array.isArray(body.events) ? (body.events as InEvent[]) : []).slice(0, 50);
  if (events.length === 0) return new NextResponse(null, { status: 204 });

  const fwd = req.headers.get("x-forwarded-for") ?? "";
  const ip = (fwd.split(",")[0] || req.headers.get("x-real-ip") || "unknown").trim().slice(0, 64);
  const ua = str(req.headers.get("user-agent"), 160);
  const country = str(req.headers.get("x-vercel-ip-country"), 4);

  const clean = events.map((e) => ({
    t: typeof e.t === "number" && Number.isFinite(e.t) ? Math.round(e.t) : Date.now(),
    type: e.type === "click" ? "click" : "visit",
    path: str(e.path, 120),
    label: str(e.label, 60),
  }));

  const fields = {
    ip: { stringValue: ip },
    deviceId: { stringValue: str(body.deviceId, 64) },
    ua: { stringValue: ua },
    country: { stringValue: country },
    at: { integerValue: String(Date.now()) },
    events: {
      arrayValue: {
        values: clean.map((e) => ({
          mapValue: {
            fields: {
              t: { integerValue: String(e.t) },
              type: { stringValue: e.type },
              path: { stringValue: e.path },
              label: { stringValue: e.label },
            },
          },
        })),
      },
    },
  };

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/analytics_batches?key=${KEY}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields }) },
    );
    return new NextResponse(null, { status: res.ok ? 204 : 202 });
  } catch {
    return new NextResponse(null, { status: 202 });
  }
}
