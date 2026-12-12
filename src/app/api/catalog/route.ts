import { NextResponse } from "next/server";
import { getDocument, hasFirestore, queryDocuments } from "../../../lib/server/firestore";

/**
 * Fast catalogue: the published products and published site content as one small file.
 * It is cached for 30 seconds on Vercel's edge, so most visitors get it instantly instead of waiting
 * for the Firebase connection to open. Only data that is already public is returned.
 * If anything fails, the storefront quietly falls back to reading Firestore directly.
 */
export async function GET() {
  if (!hasFirestore()) return NextResponse.json({ error: "unavailable" }, { status: 503 });
  try {
    const [rows, live] = await Promise.all([
      queryDocuments("products", [{ field: "status", value: "published" }], 500),
      getDocument("site_content/live").catch(() => null),
    ]);
    const products = rows.map(({ _id, ...rest }) => ({ id: _id, ...rest }));
    const removedProducts = Array.isArray(live?.removedProducts) ? live.removedProducts : [];
    return NextResponse.json(
      { products, live, removedProducts },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } },
    );
  } catch {
    return NextResponse.json({ error: "unavailable" }, { status: 503 });
  }
}
