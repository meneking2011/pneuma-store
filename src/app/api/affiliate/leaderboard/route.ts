import { NextResponse } from "next/server";
import { hasFirestore } from "@/lib/server/firestore";
import { getAffiliateConfig, leaderboard, normCode } from "@/lib/server/affiliate";

export const dynamic = "force-dynamic";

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
  return NextResponse.json({
    top: rows.slice(0, 10).map((r) => ({ rank: r.rank, name: shortName(r.name), sales: r.sales, rate: rate(r.rank) })),
    tiers: cfg.tiers,
    baseRate: cfg.baseRate,
    milestone: { sales: cfg.milestoneSales, rate: cfg.milestoneRate },
    periodDays: cfg.periodDays,
    me: mine ? { rank: mine.rank, sales: mine.sales, rate: rate(mine.rank) } : null,
  });
}
