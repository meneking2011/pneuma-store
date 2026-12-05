"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import OrderTracking from "@/components/store/OrderTracking";
import { useCurrency } from "@/lib/currency/store";
import type { AdminOrder } from "@/lib/control/types";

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

  return (
    <main className="inner">
      <header className="inner-head">
        <p className="eyebrow">TRACK</p>
        <h1>Find your order</h1>
      </header>

      <form className="co-form glass" onSubmit={submit} style={{ maxWidth: 520 }}>
        <label>Order ID<input value={order} onChange={(e) => setOrder(e.target.value)} placeholder="PN-XXXXXXXX" autoCapitalize="characters" required /></label>
        <label>Tracking ID, or the email or full name used at checkout<input value={proof} onChange={(e) => setProof(e.target.value)} placeholder="TRK-XXXXXXXXXX" required /></label>
        {error ? <p className="co-error" role="alert">{error}</p> : null}
        <button className="btn-glass btn-strong btn-wide" disabled={busy}>{busy ? "Looking…" : "Find my order"}</button>
        <small className="inner-note">Both IDs are in the email we sent you. Works for guests and members.</small>
      </form>

      {found ? (
        <article className="ord glass" style={{ marginTop: 18, maxWidth: 720 }}>
          <header>
            <div><b>Order ID {found.number}</b><span>Tracking ID {found.trackingId}</span></div>
            <b>{format(found.amount)}</b>
          </header>
          <div className="ord-items">
            {(found.items ?? []).map((it) => (
              <div key={it.productId + (it.variant ?? "")}>
                {it.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.imageUrl} alt="" />
                ) : null}
                <span>{it.title}{it.variant ? ` · ${it.variant}` : ""} × {it.qty}</span>
              </div>
            ))}
          </div>
          <OrderTracking order={found} />
        </article>
      ) : null}

      {saved.length > 0 ? (
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 16 }}>Orders on this device</h2>
          <div className="chips" role="group" aria-label="Orders on this device">
            {saved.map((s) => (
              <button type="button" key={s.number} onClick={() => { setOrder(s.number); setProof(s.proof); void lookup(s.number, s.proof); }}>{s.number}</button>
            ))}
          </div>
        </section>
      ) : null}
      <p className="inner-note"><Link href="/shop">Keep shopping</Link></p>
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
