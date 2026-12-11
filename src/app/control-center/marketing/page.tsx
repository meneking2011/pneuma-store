"use client";

import { useEffect, useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { newId } from "@/lib/control/types";
import { mergeAffiliate, type AffiliateConfig } from "@/lib/affiliate/config";
import { formatCountdown, remainingMs, type Promo } from "@/lib/catalog/live";

const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : undefined);

type Mode = "none" | "fixed" | "loop";
const modeOf = (p: Promo): Mode => (p.loop ? "loop" : p.countdownTo ? "fixed" : "none");

export default function MarketingPage() {
  const { draft, edit } = useControl();
  const [now, setNow] = useState(0);
  useEffect(() => {
    queueMicrotask(() => setNow(Date.now()));
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!draft) return null;

  const aff = mergeAffiliate(draft.affiliate);
  const setAff = (patch: Partial<AffiliateConfig>) => edit((d) => ({ ...d, affiliate: { ...mergeAffiliate(d.affiliate), ...patch } }));
  const update = (id: string, patch: Partial<Promo>) => edit((d) => ({ ...d, promos: d.promos.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const setMode = (p: Promo, mode: Mode) => {
    if (mode === "none") update(p.id, { loop: false, countdownTo: undefined });
    if (mode === "fixed") update(p.id, { loop: false, countdownTo: p.countdownTo ?? new Date(Date.now() + 3 * 86_400_000).toISOString() });
    if (mode === "loop") update(p.id, { loop: true, loopHours: p.loopHours > 0 ? p.loopHours : 24, loopStart: p.loopStart ?? new Date().toISOString() });
  };

  return (
    <>
      <div className="cc-head">
        <h1>Marketing</h1>
        <button className="cc-btn cc-primary" onClick={() => edit((d) => ({ ...d, promos: [...d.promos, { id: newId("promo"), message: "", active: true, loop: false, loopHours: 24 }] }))}>+ New message</button>
      </div>
      <p className="cc-muted">Messages appear in a banner at the top of the store. Add a countdown for a sale, or loop it so it restarts by itself (for example every 24 hours). With several active messages, they rotate.</p>


      <div className="cc-card" style={{ marginTop: 18 }}>
        <h2>Affiliate programme</h2>
        <p className="cc-muted">Affiliates share a code. The buyer gets a discount, the affiliate earns a commission on every PAID order (never on cancelled or refunded ones). Percentages are of the sale after the buyer discount. Press Publish to make changes live.</p>
        <label className="cc-check"><input type="checkbox" checked={aff.enabled} onChange={(e) => setAff({ enabled: e.target.checked })} /> <b>Programme is open</b></label>
        <div className="cc-row">
          <label className="cc-field">Standard commission (%)<input type="number" min={0} max={90} value={aff.baseRate} onChange={(e) => setAff({ baseRate: Number(e.target.value) })} /></label>
          <label className="cc-field">Buyer discount (%)<input type="number" min={0} max={60} value={aff.buyerDiscount} onChange={(e) => setAff({ buyerDiscount: Number(e.target.value) })} /></label>
        </div>
        <div className="cc-row">
          <label className="cc-field">Milestone: paid sales needed<input type="number" min={0} value={aff.milestoneSales} onChange={(e) => setAff({ milestoneSales: Number(e.target.value) })} /></label>
          <label className="cc-field">Milestone commission (%)<input type="number" min={0} max={90} value={aff.milestoneRate} onChange={(e) => setAff({ milestoneRate: Number(e.target.value) })} /></label>
        </div>
        <h3 style={{ margin: "14px 0 6px" }}>Leaderboard rewards</h3>
        <p className="cc-muted">Top affiliates earn a higher rate while they hold that rank. Everyone else gets the standard or milestone rate. An affiliate always gets the best rate that applies to them.</p>
        <div className="cc-row">
          {aff.tiers.map((t, i) => (
            <label className="cc-field" key={i}>Rank {i + 1} (%)
              <input type="number" min={0} max={90} value={t} onChange={(e) => setAff({ tiers: aff.tiers.map((x, j) => (j === i ? Number(e.target.value) : x)) })} />
            </label>
          ))}
        </div>
        <div className="cc-actions">
          <button className="cc-btn" onClick={() => setAff({ tiers: [...aff.tiers, aff.baseRate] })}>+ Add a rank</button>
          {aff.tiers.length > 0 ? <button className="cc-btn" onClick={() => setAff({ tiers: aff.tiers.slice(0, -1) })}>Remove last rank</button> : null}
        </div>
        <h3 style={{ margin: "14px 0 6px" }}>Add names to the leaderboard by hand</h3>
        <p className="cc-muted">Shown on the public leaderboard next to real affiliates (ordered by sales). They do not change any real affiliate&apos;s commission rate.</p>
        {aff.manualBoard.map((m) => (
          <div className="cc-row" key={m.id}>
            <label className="cc-field">Name<input value={m.name} onChange={(e) => setAff({ manualBoard: aff.manualBoard.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)) })} /></label>
            <label className="cc-field">Sales<input type="number" min={0} value={m.sales} onChange={(e) => setAff({ manualBoard: aff.manualBoard.map((x) => (x.id === m.id ? { ...x, sales: Number(e.target.value) } : x)) })} /></label>
            <label className="cc-field">Earned ($)<input type="number" min={0} value={m.earned} onChange={(e) => setAff({ manualBoard: aff.manualBoard.map((x) => (x.id === m.id ? { ...x, earned: Number(e.target.value) } : x)) })} /></label>
            <label className="cc-field">Rate (%)<input type="number" min={0} max={90} value={m.rate} onChange={(e) => setAff({ manualBoard: aff.manualBoard.map((x) => (x.id === m.id ? { ...x, rate: Number(e.target.value) } : x)) })} /></label>
            <button className="cc-btn cc-small cc-danger" onClick={() => setAff({ manualBoard: aff.manualBoard.filter((x) => x.id !== m.id) })}>Remove</button>
          </div>
        ))}
        <div className="cc-actions"><button className="cc-btn" onClick={() => setAff({ manualBoard: [...aff.manualBoard, { id: `m${Date.now()}`, name: "", sales: 0, earned: 0, rate: aff.baseRate }] })}>+ Add a name</button></div>
        <label className="cc-field">Ranking looks at the last (days, 0 = all time)<input type="number" min={0} value={aff.periodDays} onChange={(e) => setAff({ periodDays: Number(e.target.value) })} /></label>
      </div>

      <h2 style={{ margin: "22px 0 8px" }}>Banner messages</h2>
      <div className="cc-list">
        {draft.promos.length === 0 ? <div className="cc-card cc-muted">No messages yet.</div> : null}
        {draft.promos.map((p) => {
          const mode = modeOf(p);
          const left = remainingMs(p, now);
          return (
            <div className="cc-item" key={p.id}>
              <label className="cc-field">Message<input value={p.message} onChange={(e) => update(p.id, { message: e.target.value })} placeholder="e.g. 20% off everything this weekend" /></label>
              <div className="cc-row">
                <label className="cc-field">Link (optional)<input value={p.link ?? ""} onChange={(e) => update(p.id, { link: e.target.value || undefined })} placeholder="/shop" /></label>
                <label className="cc-field">Countdown
                  <select value={mode} onChange={(e) => setMode(p, e.target.value as Mode)}>
                    <option value="none">No countdown</option>
                    <option value="fixed">Counts down to a date</option>
                    <option value="loop">Loops (restarts automatically)</option>
                  </select>
                </label>
                {mode === "fixed" ? (
                  <>
                    <label className="cc-field">Ends at<input type="datetime-local" value={toLocalInput(p.countdownTo)} onChange={(e) => update(p.id, { countdownTo: fromLocalInput(e.target.value) })} /></label>
                    <label className="cc-field">Or: ends in … hours from now
                      <input type="number" min="1" step="1" placeholder="e.g. 48" onChange={(e) => { const h = Number(e.target.value); if (h > 0) update(p.id, { countdownTo: new Date(Date.now() + h * 3_600_000).toISOString() }); }} />
                    </label>
                  </>
                ) : null}
                {mode === "loop" ? (
                  <>
                    <label className="cc-field">Repeats every (hours)<input type="number" min="1" step="1" value={p.loopHours} onChange={(e) => update(p.id, { loopHours: Math.max(1, Number(e.target.value) || 24) })} /></label>
                    <label className="cc-field">First cycle starts<input type="datetime-local" value={toLocalInput(p.loopStart)} onChange={(e) => update(p.id, { loopStart: fromLocalInput(e.target.value) })} /></label>
                  </>
                ) : null}
              </div>
              <div className="cc-row">
                <label className="cc-field">Who sees this message
                  <select value={p.audience ?? "all"} onChange={(e) => update(p.id, { audience: e.target.value as "all" | "affiliates" })}>
                    <option value="all">Everyone (banner at the top of the store)</option>
                    <option value="affiliates">Affiliates only (their dashboard)</option>
                  </select>
                </label>
                {(p.audience ?? "all") === "all" ? (
                  <label className="cc-field">Sale % on ALL products while this message is active (optional)
                    <input type="number" min="0" max="90" step="1" value={p.discountPct ?? ""} placeholder="e.g. 20" onChange={(e) => update(p.id, { discountPct: e.target.value === "" ? undefined : Math.max(0, Math.min(90, Number(e.target.value) || 0)) })} />
                  </label>
                ) : null}
              </div>
              {(p.audience ?? "all") === "all" && (p.discountPct ?? 0) > 0 ? (
                <p className="cc-muted">Shoppers will see each price you set as the NEW price, with a struck-through old price {p.discountPct}% higher. Please make sure the old price is a price you really charged before: showing a made-up &quot;was&quot; price can be treated as misleading advertising in some countries.</p>
              ) : null}
              <div className="cc-actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <label className="cc-check"><input type="checkbox" checked={p.active} onChange={(e) => update(p.id, { active: e.target.checked })} /> Active</label>
                <span className="cc-muted">Preview: {p.message || "…"} {left !== null ? <b>{left > 0 ? formatCountdown(left) : "ended"}</b> : null}</span>
                <button className="cc-btn cc-small cc-danger" onClick={() => edit((d) => ({ ...d, promos: d.promos.filter((x) => x.id !== p.id) }))}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
