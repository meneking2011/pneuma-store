"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useMyAffiliate } from "@/lib/affiliate/useMyAffiliate";

type Board = {
  top: { rank: number; name: string; sales: number; earned: number; rate: number }[];
  tiers: number[];
  baseRate: number;
  milestone: { sales: number; rate: number };
  periodDays: number;
  me: { rank: number; sales: number; rate: number } | null;
};

export default function LeaderboardPage() {
  const { aff } = useMyAffiliate();
  const [b, setB] = useState<Board | null>(null);
  useEffect(() => {
    fetch(`/api/affiliate/leaderboard${aff?.code ? `?code=${aff.code}` : ""}`).then((r) => r.json()).then(setB).catch(() => setB({ top: [], tiers: [], baseRate: 10, milestone: { sales: 0, rate: 0 }, periodDays: 0, me: null }));
  }, [aff?.code]);

  return (
    <main className="inner">
      <div className="aff-card glass">
        <p className="aff-kicker">Affiliate leaderboard</p>
        <h1>Top affiliates</h1>
        {b ? (
          <>
            <p>
              Ranked by paid sales {b.periodDays > 0 ? `in the last ${b.periodDays} days` : "of all time"}.{" "}
              {b.tiers.map((t, i) => `Rank ${i + 1}: ${t}%`).join(" · ")}
              {b.tiers.length ? " · " : ""}Everyone else: {b.baseRate}%{b.milestone.sales > 0 ? `, or ${b.milestone.rate}% after ${b.milestone.sales} paid sales` : ""}.
            </p>
            {b.me ? <p><b>You are #{b.me.rank}</b> with {b.me.sales} paid sale{b.me.sales === 1 ? "" : "s"} (earning {b.me.rate}%).</p> : null}
            {b.top.length === 0 ? <p>No sales yet. Be the first!</p> : (
              <ol className="aff-board">
                {b.top.map((r) => (
                  <li key={r.rank}><span>#{r.rank}</span><b>{r.name}</b><span>{r.sales} sales</span><span>${Math.round(r.earned)} earned · {r.rate}%</span></li>
                ))}
              </ol>
            )}
          </>
        ) : <p>Loading…</p>}
        <Link className="btn-glass" href="/affiliate/dashboard">My dashboard</Link>
      </div>
    </main>
  );
}
