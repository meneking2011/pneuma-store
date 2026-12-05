import { createDocument, getDocument, incrementFields, queryDocuments, updateDocument } from "./firestore";
import { mergeAffiliate, type AffiliateConfig } from "../affiliate/config";

export const normCode = (s: unknown) => (typeof s === "string" ? s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) : "");
const round2 = (n: number) => Math.round(n * 100) / 100;

export async function getAffiliateConfig(): Promise<AffiliateConfig> {
  const live = (await getDocument("site_content/live").catch(() => null)) ?? {};
  return mergeAffiliate(live.affiliate);
}

export async function lookupCode(code: string): Promise<{ uid: string; name: string } | null> {
  const c = normCode(code);
  if (!c) return null;
  const d = await getDocument(`affiliate_codes/${c}`).catch(() => null);
  return d && typeof d.uid === "string" ? { uid: d.uid, name: String(d.name ?? "") } : null;
}

export type Standing = { uid: string; code: string; name: string; sales: number; earned: number; rank: number };
let cache: { at: number; key: string; rows: Standing[] } | null = null;

/** Ranking by paid sales in the leaderboard period (most sales first, then most earned). */
export async function leaderboard(cfg: AffiliateConfig): Promise<Standing[]> {
  const key = String(cfg.periodDays);
  if (cache && cache.key === key && Date.now() - cache.at < 60_000) return cache.rows;
  const filters = [{ field: "status", op: "IN" as const, value: ["unpaid", "paid"] }];
  const all = await queryDocuments("referrals", filters, 5000).catch(() => []);
  const cutoff = cfg.periodDays > 0 ? Date.now() - cfg.periodDays * 86_400_000 : 0;
  const by = new Map<string, Standing>();
  for (const r of all) {
    const at = typeof r.settledAt === "number" ? r.settledAt : typeof r.createdAt === "number" ? r.createdAt : 0;
    if (at < cutoff) continue;
    const uid = String(r.affiliateUid ?? "");
    if (!uid) continue;
    const s = by.get(uid) ?? { uid, code: String(r.code ?? ""), name: String(r.affiliateName ?? ""), sales: 0, earned: 0, rank: 0 };
    s.sales += 1;
    s.earned += typeof r.commission === "number" ? r.commission : 0;
    by.set(uid, s);
  }
  const rows = [...by.values()].sort((a, b) => b.sales - a.sales || b.earned - a.earned).map((s, i) => ({ ...s, earned: round2(s.earned), rank: i + 1 }));
  cache = { at: Date.now(), key, rows };
  return rows;
}

/** The commission rate that applies to this affiliate right now: best of base, milestone and leaderboard tier. */
export async function rateFor(uid: string, cfg: AffiliateConfig): Promise<number> {
  let rate = cfg.baseRate;
  const aff = await getDocument(`affiliates/${uid}`).catch(() => null);
  if (typeof aff?.customRate === "number" && aff.customRate >= 0) return aff.customRate; // set by the owner for this affiliate
  const sales = typeof aff?.totalSales === "number" ? aff.totalSales : 0;
  if (cfg.milestoneSales > 0 && sales >= cfg.milestoneSales) rate = Math.max(rate, cfg.milestoneRate);
  const rows = await leaderboard(cfg);
  const me = rows.find((r) => r.uid === uid);
  if (me && cfg.tiers[me.rank - 1] !== undefined) rate = Math.max(rate, cfg.tiers[me.rank - 1]);
  return rate;
}

/** Called at checkout: the order exists but is not paid yet → referral is "pending". */
export async function createPendingReferral(p: { orderId: string; uid: string; code: string; name: string; sellPrice: number; currency: string }) {
  await createDocument("referrals", p.orderId, {
    orderId: p.orderId,
    affiliateUid: p.uid,
    code: p.code,
    affiliateName: p.name,
    sellPrice: round2(p.sellPrice),
    currency: p.currency,
    commission: 0,
    rate: 0,
    status: "pending",
    createdAt: Date.now(),
  });
}

/** Called when an order is paid: pending → unpaid (commission owed to the affiliate). Safe to call twice. */
export async function settleReferral(orderId: string): Promise<void> {
  const r = await getDocument(`referrals/${orderId}`).catch(() => null);
  if (!r || r.status !== "pending") return;
  const cfg = await getAffiliateConfig();
  const uid = String(r.affiliateUid);
  const rate = await rateFor(uid, cfg);
  const commission = round2((Number(r.sellPrice) * rate) / 100);
  await updateDocument(`referrals/${orderId}`, { status: "unpaid", rate, commission, settledAt: Date.now() });
  await incrementFields(`affiliates/${uid}`, { totalSales: 1, totalEarned: commission });
  cache = null;
}

/** Cancelled or refunded orders earn nothing. A referral that was already paid out is only flagged for you to review. */
export async function cancelReferral(orderId: string): Promise<void> {
  const r = await getDocument(`referrals/${orderId}`).catch(() => null);
  if (!r) return;
  const uid = String(r.affiliateUid);
  if (r.status === "pending") await updateDocument(`referrals/${orderId}`, { status: "cancelled", cancelledAt: Date.now() });
  else if (r.status === "unpaid") {
    await updateDocument(`referrals/${orderId}`, { status: "cancelled", cancelledAt: Date.now() });
    await incrementFields(`affiliates/${uid}`, { totalSales: -1, totalEarned: -Number(r.commission || 0) });
  } else if (r.status === "paid") await updateDocument(`referrals/${orderId}`, { clawback: true });
  cache = null;
}
