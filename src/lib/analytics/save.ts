/** Server side: writes one analytics document through the Firestore REST API (create only, see firestore.rules). */
const PROJECT = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
const KEY = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;

export type SavedEvent = { t: number; type: "visit" | "click"; path: string; label: string };

export async function saveBatch(headers: Headers, deviceId: string, ua: string, events: SavedEvent[]): Promise<boolean> {
  if (!PROJECT || !KEY) return false;
  // Vercel sets x-real-ip itself; the first x-forwarded-for entry is the fallback.
  const ip = (headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0] || "unknown").trim().slice(0, 64);
  const s = (v: string) => ({ stringValue: v });
  const n = (v: number) => ({ integerValue: String(v) });
  const fields = {
    ip: s(ip),
    deviceId: s(deviceId.slice(0, 64)),
    ua: s(ua.slice(0, 500)),
    country: s((headers.get("x-vercel-ip-country") ?? "").slice(0, 4)),
    at: n(Date.now()),
    events: { arrayValue: { values: events.map((e) => ({ mapValue: { fields: { t: n(e.t), type: s(e.type), path: s(e.path), label: s(e.label) } } })) } },
  };
  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/analytics_batches?key=${KEY}`,
      { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fields }) },
    );
    return res.ok;
  } catch {
    return false;
  }
}
