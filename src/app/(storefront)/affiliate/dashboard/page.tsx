"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { doc, setDoc } from "firebase/firestore";
import { useCustomer } from "@/components/store/CustomerProvider";
import { db } from "@/lib/firebase/client";
import { formatBase } from "@/lib/currency/store";
import { accountNumberError, bankNameError, firstError, nameError, routingError, swiftIbanError } from "@/lib/validate";
import MarkSeen from "@/components/store/MarkSeen";
import PromoBar from "@/components/store/PromoBar";
import { useMyAffiliate } from "@/lib/affiliate/useMyAffiliate";

const STATUS_LABEL = { pending: "Referred, not paid yet", unpaid: "Earned, awaiting payout", paid: "Paid to you", cancelled: "Cancelled" } as const;
const mask = (n?: string) => (n ? `•••• ${n.slice(-4)}` : "");

export default function AffiliateDashboard() {
  const c = useCustomer();
  const { aff, referrals, payout, loading } = useMyAffiliate({ includeDetails: true });
  const [rank, setRank] = useState<{ rank: number; rate: number; sales: number } | null>(null);
  const [copied, setCopied] = useState("");
  const [editing, setEditing] = useState(false);
  const [f, setF] = useState({ accountName: "", accountNumber: "", bank: "", country: "", routingNumber: "", swiftIban: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!aff?.code) return;
    fetch(`/api/affiliate/leaderboard?code=${aff.code}`).then((r) => r.json()).then((j: { me: typeof rank }) => setRank(j.me)).catch(() => undefined);
  }, [aff?.code]);

  useEffect(() => {
    if (!payout) return;
    const payoutForm = { accountName: payout.accountName ?? "", accountNumber: "", bank: payout.bank ?? "", country: payout.country ?? "", routingNumber: payout.routingNumber ?? "", swiftIban: payout.swiftIban ?? "", note: payout.note ?? "" };
    queueMicrotask(() => setF((current) => ({ ...current, ...payoutForm })));
  }, [payout]);

  if (loading) return <main className="inner"><div className="aff-card glass"><p>Loading…</p></div></main>;
  if (!c.user) {
    return (
      <main className="inner"><div className="aff-card glass">
        <h1>Your affiliate dashboard</h1>
        <p>Sign in to see your earnings.</p>
        <button className="btn-glass btn-strong" onClick={() => c.openAuth("/affiliate/dashboard")}>Sign in</button>
      </div></main>
    );
  }
  if (!aff) {
    return (
      <main className="inner"><div className="aff-card glass">
        <h1>You are not an affiliate yet</h1>
        <Link className="btn-glass btn-strong" href="/affiliate">Join the programme</Link>
      </div></main>
    );
  }

  const link = `${typeof window !== "undefined" ? window.location.origin : ""}/?ref=${aff.code}`;
  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 1600);
    } catch {
      /* ignore */
    }
  };
  const paid = referrals.filter((r) => r.status === "paid");
  const unpaid = referrals.filter((r) => r.status === "unpaid");
  const pending = referrals.filter((r) => r.status === "pending");
  const unpaidTotal = unpaid.reduce((s, r) => s + r.commission, 0);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!db || !c.user) return;
    setSaving(true);
    setMsg("");
    try {
      const number = f.accountNumber.trim() || (editing && payout?.accountNumber ? payout.accountNumber : "");
      const bad = firstError(nameError(f.accountName, "account name (as it appears at your bank)"), bankNameError(f.bank), accountNumberError(number), routingError(f.routingNumber), swiftIbanError(f.swiftIban));
      if (bad) throw new Error(bad);
      await setDoc(doc(db, "affiliate_payout", c.user.uid), {
        uid: c.user.uid,
        name: aff.name,
        email: aff.email,
        accountName: f.accountName.trim(),
        accountNumber: number,
        bank: f.bank,
        country: f.country.trim(),
        routingNumber: f.routingNumber.trim(),
        swiftIban: f.swiftIban.replace(/\s/g, "").toUpperCase(),
        note: f.note.trim().slice(0, 300),
        confirmedAt: Date.now(),
        updatedAt: Date.now(),
      });
      setEditing(false);
      setMsg("Confirmed. Your payout details have been sent to us. You will be paid weekly.");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save. Please try again.");
    }
    setSaving(false);
  };

  const showForm = editing || !payout?.accountNumber;

  return (
    <main className="inner">
      <MarkSeen kind="affiliate" />
      <div className="aff-card glass">
        <PromoBar audience="affiliates" />
        <p className="aff-kicker">Affiliate dashboard</p>
        <h1>Hi {aff.name.split(/\s+/)[0]}</h1>
        <div className="aff-code">{aff.code}</div>
        <div className="aff-actions">
          <button className="btn-glass" onClick={() => copy("code", aff.code)}>{copied === "code" ? "Copied ✓" : "Copy code"}</button>
          <button className="btn-glass" onClick={() => copy("link", link)}>{copied === "link" ? "Copied ✓" : "Copy link"}</button>
          <Link className="btn-glass" href="/affiliate/kit">Starter kit</Link>
          <Link className="btn-glass" href="/affiliate/leaderboard">Leaderboard</Link>
        </div>
        <p className="aff-muted">Your link: {link}</p>

        <div className="aff-stats">
          <div><b>{aff.clicks ?? 0}</b><span>Link clicks</span></div>
          <div><b>{referrals.filter((r) => r.status !== "cancelled").length}</b><span>Referred</span></div>
          <div><b>{pending.length}</b><span>Referred, not paid yet</span></div>
          <div><b>{aff.totalSales ?? 0}</b><span>Paid orders</span></div>
          <div><b>{formatBase(aff.totalEarned ?? 0)}</b><span>Total earned</span></div>
          <div><b>{formatBase(unpaidTotal)}</b><span>Unpaid to you</span></div>
          <div><b>{formatBase(aff.totalPaid ?? 0)}</b><span>Paid out</span></div>
          <div><b>{rank ? `#${rank.rank}` : "–"}</b><span>{rank ? `Rank (${rank.rate}% rate)` : "Rank"}</span></div>
        </div>
      </div>

      <div className="aff-card glass">
        <h2>Payout account</h2>
        <p className="aff-muted">We pay weekly. Only you and the store owner can see these details.</p>
        {!showForm && payout ? (
          <>
            <p><b>{payout.bank}</b> · {payout.accountName} · {mask(payout.accountNumber)}</p>
            <p className="aff-muted">{payout.confirmedAt ? `Confirmed ${new Date(payout.confirmedAt).toLocaleDateString()}` : ""}</p>
            <button className="btn-glass" onClick={() => setEditing(true)}>Change details</button>
          </>
        ) : (
          <form className="aff-form" onSubmit={save}>
            <label>Account holder&apos;s legal name (exactly as at your bank)<input value={f.accountName} onChange={(e) => setF({ ...f, accountName: e.target.value })} required maxLength={80} /></label>
            <label>Bank or wallet name<input value={f.bank} onChange={(e) => setF({ ...f, bank: e.target.value })} required maxLength={80} placeholder="Type the name of your bank" /></label>
            <label>Account number / IBAN{editing && payout?.accountNumber ? ` (currently ${mask(payout.accountNumber)}, leave empty to keep)` : ""}
              <input value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value.replace(/[^A-Za-z0-9 \-]/g, "") })} maxLength={40} autoComplete="off" />
            </label>
            <label>Country of the account<input value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} maxLength={60} required /></label>
            <label>Routing number / sort code / branch code (if your country uses one)<input value={f.routingNumber} onChange={(e) => setF({ ...f, routingNumber: e.target.value })} maxLength={14} /></label>
            <label>SWIFT / BIC code (for international transfers)<input value={f.swiftIban} onChange={(e) => setF({ ...f, swiftIban: e.target.value })} maxLength={34} /></label>
            <label>Anything else we need to pay you (optional)<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} maxLength={300} /></label>
            <button className="btn-glass btn-strong" disabled={saving}>{saving ? "Sending…" : "Confirm and send to the store"}</button>
          </form>
        )}
        {msg ? <p role="status">{msg}</p> : null}
      </div>

      <div className="aff-card glass">
        <h2>Your referrals</h2>
        {referrals.length === 0 ? <p className="aff-muted">No referrals yet. Share your link to get started.</p> : (
          <div style={{ overflowX: "auto" }}>
            <table className="aff-table">
              <thead><tr><th>Date</th><th>Order</th><th>Commission</th><th>Status</th></tr></thead>
              <tbody>
                {referrals.map((r) => (
                  <tr key={r.id}>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td>{r.orderId}</td>
                    <td>{r.status === "pending" ? "after payment" : formatBase(r.commission)}</td>
                    <td data-s={r.status}>{STATUS_LABEL[r.status]}{r.status === "paid" && r.payoutDate ? ` (${r.payoutDate})` : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {paid.length ? <p className="aff-muted">{paid.length} payout{paid.length > 1 ? "s" : ""} received.</p> : null}
      </div>
    </main>
  );
}
