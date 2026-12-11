"use client";

import { useEffect, useMemo, useState } from "react";
import { markReferralsPaid, setAffiliateRate, useAffiliateAdmin } from "@/lib/control/data";

const money = (n: number) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
const startOfWeek = (offset: number) => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - offset * 7); // Monday
  return d.getTime();
};
const METHODS = ["Bank transfer", "OPay", "PalmPay", "PayPal", "Other"];

export default function AffiliatesPage() {
  const { affiliates, referrals, payouts, loading } = useAffiliateAdmin();
  const [week, setWeek] = useState<"all" | "this" | "last">("all");
  const [method, setMethod] = useState(METHODS[0]);
  const [date, setDate] = useState("");
  useEffect(() => {
    queueMicrotask(() => setDate(new Date().toISOString().slice(0, 10)));
  }, []);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState("");

  const inWeek = (t?: number) => {
    if (week === "all") return true;
    const from = startOfWeek(week === "this" ? 0 : 1);
    const to = week === "this" ? Infinity : startOfWeek(0);
    return typeof t === "number" && t >= from && t < to;
  };

  const rows = useMemo(
    () =>
      affiliates
        .map((a) => {
          const mine = referrals.filter((r) => r.affiliateUid === a.id);
          const unpaid = mine.filter((r) => r.status === "unpaid" && inWeek(r.settledAt ?? r.createdAt));
          return {
            a,
            mine,
            unpaid,
            unpaidTotal: unpaid.reduce((s, r) => s + r.commission, 0),
            pending: mine.filter((r) => r.status === "pending").length,
            paid: mine.filter((r) => r.status === "paid").length,
          };
        })
        .sort((x, y) => y.unpaidTotal - x.unpaidTotal),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [affiliates, referrals, week],
  );
  const owed = rows.reduce((s, r) => s + r.unpaidTotal, 0);

  const pay = async (key: string, ids: string[]) => {
    if (ids.length === 0) return;
    if (!window.confirm(`Mark ${ids.length} commission${ids.length > 1 ? "s" : ""} as paid via ${method} on ${date}?`)) return;
    setBusy(key);
    setMsg("");
    try {
      await markReferralsPaid(ids, method, date);
      setMsg("Marked as paid.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Could not update.");
    }
    setBusy("");
  };

  return (
    <>
      <div className="cc-head"><h1>Affiliates &amp; payouts</h1></div>
      <p className="cc-muted">Pay your affiliates once a week. Pick the week, send the money from your bank or wallet using the account details below, then press Mark as paid. Commission only counts once the customer&apos;s order is paid. Percentages are set in Marketing.</p>

      <div className="cc-card">
        <div className="cc-row">
          <label className="cc-field">Show unpaid commission for
            <select value={week} onChange={(e) => setWeek(e.target.value as "all" | "this" | "last")}>
              <option value="all">All time</option>
              <option value="this">This week</option>
              <option value="last">Last week (pay now)</option>
            </select>
          </label>
          <label className="cc-field">Paid by
            <select value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
          </label>
          <label className="cc-field">Payout date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        </div>
        <p><b>Total owed in this view: {money(owed)}</b></p>
        {msg ? <p className="cc-muted" role="status">{msg}</p> : null}
      </div>

      {loading ? <div className="cc-card cc-muted">Loading…</div> : null}
      {!loading && rows.length === 0 ? <div className="cc-card cc-muted">No affiliates have signed up yet.</div> : null}

      <div className="cc-list">
        {rows.map(({ a, mine, unpaid, unpaidTotal, pending, paid }) => {
          const p = payouts[a.id];
          return (
            <div className="cc-item" key={a.id}>
              <div className="cc-head" style={{ margin: 0 }}>
                <div>
                  <b>{a.name}</b> <span className="cc-pill">{a.code}</span>
                  <div className="cc-muted">{a.email} · WhatsApp {a.whatsapp}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <b>{money(unpaidTotal)}</b> owed
                  <div className="cc-muted">earned {money(a.totalEarned ?? 0)} · paid {money(a.totalPaid ?? 0)}</div>
                </div>
              </div>
              <div className="cc-muted">Clicks {a.clicks ?? 0} · referred (awaiting payment) {pending} · paid orders {a.totalSales ?? 0} · payouts made {paid}</div>

              {p?.accountNumber ? (
                <div className="cc-card" style={{ marginTop: 8 }}>
                  <b>Payout account {p.confirmedAt ? "(confirmed by affiliate)" : "(not confirmed)"}</b>
                  <div>{p.accountName} · {p.bank}</div>
                  <div>Account number: <b>{p.accountNumber}</b></div>
                  {p.routingNumber ? <div>Routing / sort code: {p.routingNumber}</div> : null}
                  {p.swiftIban ? <div>SWIFT / IBAN: {p.swiftIban}</div> : null}
                  {p.country ? <div>Country: {p.country}</div> : null}
                  {p.note ? <div className="cc-muted">{p.note}</div> : null}
                </div>
              ) : (
                <div className="cc-muted" style={{ marginTop: 6 }}>No payout account added yet. Message them on WhatsApp to add one.</div>
              )}

              <div className="cc-row" style={{ alignItems: "end" }}>
                <label className="cc-field">Personal commission % for {a.name.split(" ")[0]} (empty = normal rules)
                  <input type="number" min={0} max={90} defaultValue={a.customRate ?? ""} onBlur={async (e) => {
                    const v = e.target.value === "" ? null : Number(e.target.value);
                    if ((v ?? null) === (a.customRate ?? null)) return;
                    try { await setAffiliateRate(a.id, v); setMsg("Rate saved."); } catch (err) { setMsg(err instanceof Error ? err.message : "Could not save the rate."); }
                  }} />
                </label>
              </div>
              <div className="cc-actions">
                <button className="cc-btn cc-primary" disabled={unpaid.length === 0 || busy === a.id} onClick={() => pay(a.id, unpaid.map((r) => r.id))}>
                  {busy === a.id ? "Saving…" : `Mark ${unpaid.length} as paid (${money(unpaidTotal)})`}
                </button>
                <button className="cc-btn" onClick={() => setOpen(open === a.id ? "" : a.id)}>{open === a.id ? "Hide referrals" : `Referrals (${mine.length})`}</button>
              </div>

              {open === a.id ? (
                <div style={{ overflowX: "auto", marginTop: 8 }}>
                  <table className="cc-table">
                    <thead><tr><th>Date</th><th>Order</th><th>Sale</th><th>Rate</th><th>Commission</th><th>Status</th><th>Paid</th></tr></thead>
                    <tbody>
                      {mine.map((r) => (
                        <tr key={r.id}>
                          <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                          <td>{r.orderId}</td>
                          <td>{money(r.sellPrice)}</td>
                          <td>{r.rate ? `${r.rate}%` : "–"}</td>
                          <td>{money(r.commission)}</td>
                          <td>{r.status}{r.clawback ? " (order cancelled after payout)" : ""}</td>
                          <td>{r.status === "paid" ? `${r.payoutDate ?? ""} ${r.payoutMethod ?? ""}` : ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}
