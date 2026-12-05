import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** The visitor's country from the hosting network (Vercel adds it from the IP address). Nothing is stored. */
export async function GET(req: Request) {
  const country = req.headers.get("x-vercel-ip-country") || req.headers.get("cf-ipcountry") || "";
  return NextResponse.json({ country: /^[A-Za-z]{2}$/.test(country) ? country.toUpperCase() : "" }, { headers: { "Cache-Control": "no-store" } });
}
