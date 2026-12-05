/** Affiliate programme settings. Edited in Control Center → Marketing, published to site_content/live.affiliate. */
export type AffiliateConfig = {
  enabled: boolean;
  /** Standard commission, % of the sale (the buyer's discounted subtotal). */
  baseRate: number;
  /** After this many paid sales an affiliate earns milestoneRate. */
  milestoneSales: number;
  milestoneRate: number;
  /** Discount the buyer gets when using a code, %. */
  buyerDiscount: number;
  /** Leaderboard rates: index 0 = rank 1, index 1 = rank 2 … */
  tiers: number[];
  /** Leaderboard looks at the last N days. 0 = all time. */
  periodDays: number;
  /** Names the owner adds to the public leaderboard by hand (real affiliates are added automatically). */
  manualBoard: ManualEntry[];
};

export type ManualEntry = { id: string; name: string; sales: number; earned: number; rate: number };

export const DEFAULT_AFFILIATE: AffiliateConfig = {
  enabled: true,
  baseRate: 10,
  milestoneSales: 20,
  milestoneRate: 15,
  buyerDiscount: 10,
  tiers: [20, 17, 15],
  periodDays: 30,
  manualBoard: [],
};

export const mergeAffiliate = (v: unknown): AffiliateConfig => {
  const x = (v && typeof v === "object" ? v : {}) as Partial<AffiliateConfig>;
  const num = (n: unknown, d: number) => (typeof n === "number" && Number.isFinite(n) && n >= 0 ? n : d);
  return {
    enabled: x.enabled !== false,
    baseRate: num(x.baseRate, DEFAULT_AFFILIATE.baseRate),
    milestoneSales: num(x.milestoneSales, DEFAULT_AFFILIATE.milestoneSales),
    milestoneRate: num(x.milestoneRate, DEFAULT_AFFILIATE.milestoneRate),
    buyerDiscount: Math.min(60, num(x.buyerDiscount, DEFAULT_AFFILIATE.buyerDiscount)),
    tiers: Array.isArray(x.tiers) ? x.tiers.map((t) => num(t, 0)).slice(0, 10) : DEFAULT_AFFILIATE.tiers,
    periodDays: num(x.periodDays, DEFAULT_AFFILIATE.periodDays),
    manualBoard: Array.isArray(x.manualBoard)
      ? x.manualBoard.slice(0, 50).map((m, i) => ({ id: String(m?.id ?? `m${i}`), name: String(m?.name ?? "").slice(0, 60), sales: num(m?.sales, 0), earned: num(m?.earned, 0), rate: num(m?.rate, 0) }))
      : [],
  };
};
