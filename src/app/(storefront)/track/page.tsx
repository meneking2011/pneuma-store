"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import OrderTracking from "@/components/store/OrderTracking";
import { useCurrency } from "@/lib/currency/store";
import { TRACKING_STAGES, type AdminOrder } from "@/lib/control/types";

type Found = AdminOrder & { trackingId?: string };
type Saved = { number: string; proof: string };
const KEY = "pneuma.myorders";

const readSaved = (): Saved[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const writeSaved = (list: Saved[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    /* storage unavailable: lookup still works, it just is not remembered */
  }
};

function Inner() {
  const params = useSearchParams();
  const { format } = useCurrency();
  const [order, setOrder] = useState("");
  const [proof, setProof] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [copied, setCopied] = useState("");

  const lookup = useCallback(async (num: string, pr: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/order-lookup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: num, proof: pr }) });
      const data = (await res.json()) as { order?: Found; error?: string };
      if (!res.ok || !data.order) throw new Error(data.error || "Not found.");
      setFound({ ...data.order, id: data.order.number });
      const rest = readSaved().filter((s) => s.number !== data.order!.number);
      writeSaved([{ number: data.order.number, proof: data.order.trackingId || pr }, ...rest]);
      setSaved(readSaved());
    } catch (e) {
      setFound(null);
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => setSaved(readSaved()));
    const o = params.get("order");
    const t = params.get("t");
    if (o && t) {
      queueMicrotask(() => {
        setOrder(o);
        setProof(t);
        void lookup(o, t);
      });
    }
  }, [params, lookup]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    void lookup(order, proof);
  };

  const copy = async (what: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      /* ignore */
    }
  };
  const paid = found && (found.status === "paid" || found.status === "fulfilled");
  const badge = !found ? "" : found.status === "cancelled" ? "Cancelled" : !paid ? "Waiting for payment" : (TRACKING_STAGES.find((x) => x.id === (found.trackingStage ?? "placed"))?.label ?? "Paid");

  return (
    <main className="inner tk">
      <header className="tk-head">
        <p className="eyebrow">TRACK</p>
        <h1>Track your order</h1>
        <p className="tk-sub">Enter the two details from your confirmation email. No account needed.</p>
      </header>

      <form className="tk-card glass" onSubmit={submit}>
        <div className="tk-field">
          <label htmlFor="tk-order">Order ID</label>
          <input id="tk-order" value={order} onChange={(e) => setOrder(e.target.value.toUpperCase())} placeholder="PN-XXXXXXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} required />
          <small>Starts with PN-</small>
        </div>
        <div className="tk-field">
          <label htmlFor="tk-proof">Tracking ID</label>
          <input id="tk-proof" value={proof} onChange={(e) => setProof(e.target.value)} placeholder="TRK-XXXXXXXXXX" autoComplete="off" spellCheck={false} required />
          <small>Starts with TRK-. You can also use the email address or full name you gave at checkout.</small>
        </div>
        {error ? <p className="tk-error" role="alert">{error}</p> : null}
        <button className="btn-glass btn-strong btn-wide" disabled={busy}>{busy ? "Looking…" : "Find my order"}</button>
      </form>

      {found ? (
        <article className="tk-card tk-result glass" aria-live="polite">
          <div className="tk-top">
            <span className="tk-badge" data-s={found.status}>{badge}</span>
            <div className="tk-total"><small>Total</small><b>{format(found.amount)}</b></div>
          </div>

          <div className="tk-ids">
            <div className="tk-id">
              <small>Order ID</small>
              <b>{found.number}</b>
              <button type="button" onClick={() => copy("o", found.number)}>{copied === "o" ? "Copied ✓" : "Copy"}</button>
            </div>
            <div className="tk-id">
              <small>Tracking ID</small>
              <b>{found.trackingId}</b>
              <button type="button" onClick={() => copy("t", found.trackingId ?? "")}>{copied === "t" ? "Copied ✓" : "Copy"}</button>
            </div>
          </div>

          <section className="tk-section">
            <h2>Items</h2>
            <ul className="tk-items">
              {(found.items ?? []).map((it) => (
                <li key={it.productId + (it.variant ?? "")}>
                  {it.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.imageUrl} alt="" />
                  ) : <span className="tk-noimg" />}
                  <div>
                    <b>{it.title}</b>
                    <small>{it.variant ? `${it.variant} · ` : ""}Qty {it.qty}</small>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="tk-section">
            <h2>Delivery progress</h2>
            <OrderTracking order={found} />
          </section>
        </article>
      ) : null}

      {saved.length > 0 ? (
        <section className="tk-saved">
          <h2>Recent orders on this device</h2>
          <div className="chips" role="group" aria-label="Orders on this device">
            {saved.map((s) => (
              <button type="button" key={s.number} onClick={() => { setOrder(s.number); setProof(s.proof); void lookup(s.number, s.proof); }}>{s.number}</button>
            ))}
          </div>
        </section>
      ) : null}
      <p className="tk-foot"><Link href="/shop">← Keep shopping</Link></p>
    </main>
  );
}

export default function TrackPage() {
  return (
    <Suspense fallback={<main className="inner"><p className="inner-note">Loading…</p></main>}>
      <Inner />
    </Suspense>
  );
}
