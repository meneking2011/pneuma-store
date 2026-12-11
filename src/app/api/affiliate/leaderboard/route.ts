import { NextResponse } from "next/server";
import { hasFirestore } from "@/lib/server/firestore";
import { getAffiliateConfig, leaderboard, normCode } from "@/lib/server/affiliate";

const shortName = (n: string) => {
  const p = n.trim().split(/\s+/);
  return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0] || "Affiliate";
};

/** Public leaderboard (names shortened). Add ?code=XYZ to also get that affiliate's own rank. */
export async function GET(req: Request) {
  if (!hasFirestore()) return NextResponse.json({ top: [], tiers: [], periodDays: 0 });
  const cfg = await getAffiliateConfig();
  const rows = await leaderboard(cfg);
  const code = normCode(new URL(req.url).searchParams.get("code"));
  const mine = code ? rows.find((r) => r.code === code) : undefined;
  const rate = (rank: number) => cfg.tiers[rank - 1] ?? cfg.baseRate;
  // Display board = real affiliates + names the owner added by hand, ordered by sales. Commission rates for real affiliates still use the real ranking.
  type Row = { name: string; sales: number; earned: number; rate: number; code?: string };
  const merged: Row[] = [
    ...rows.map((r) => ({ name: shortName(r.name), sales: r.sales, earned: r.earned, rate: rate(r.rank), code: r.code })),
    ...cfg.manualBoard.filter((m) => m.name.trim()).map((m) => ({ name: m.name, sales: m.sales, earned: m.earned, rate: m.rate })),
  ].sort((a, b) => b.sales - a.sales || b.earned - a.earned);
  const myIndex = code ? merged.findIndex((r) => r.code === code) : -1;
  const realMe = mine ? { sales: mine.sales, rate: rate(mine.rank) } : null;
  return NextResponse.json(
    {
      top: merged.slice(0, 10).map((r, i) => ({ rank: i + 1, name: r.name, sales: r.sales, earned: r.earned, rate: r.rate })),
      tiers: cfg.tiers,
      baseRate: cfg.baseRate,
      milestone: { sales: cfg.milestoneSales, rate: cfg.milestoneRate },
      periodDays: cfg.periodDays,
      me: realMe && myIndex >= 0 ? { rank: myIndex + 1, ...realMe } : null,
    },
    { headers: { "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=300" } },
  );
}
