"use client";

import { Fragment, useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { setOrderStatus, setOrderTracking, useOrders } from "@/lib/control/data";
import { ORDER_STATUSES, TRACKING_STAGES, type AdminOrder, type OrderStatus, type TrackingStage } from "@/lib/control/types";
import { formatBase as formatMoney } from "@/lib/currency/store";

function Manage({ o }: { o: AdminOrder }) {
  const [stage, setStage] = useState<TrackingStage>(o.trackingStage ?? "placed");
  const [num, setNum] = useState(o.trackingNumber ?? "");
  const [url, setUrl] = useState(o.trackingUrl ?? "");
  const [msg, setMsg] = useState("");
  const c = o.customer ?? {};
  return (
    <div className="cc-grid2">
      <div className="cc-card">
        <h2>Ship to</h2>
        <p style={{ margin: 0 }}>{[c.name ?? o.customerName, c.address, c.city, c.region, c.postcode, c.country].filter(Boolean).join(", ") || "No address saved"}</p>
        <p className="cc-muted" style={{ margin: 0 }}>{o.email}{c.phone ? ` · ${c.phone}` : ""}</p>
        <h2>Items</h2>
        {(o.items ?? [{ productId: o.productId, title: o.productTitle, qty: 1, price: o.amount, imageUrl: o.imageUrl }]).map((it) => (
          <div key={it.productId + (it.variant ?? "")} className="cc-actions" style={{ alignItems: "center", flexWrap: "nowrap" }}>
            {it.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="cc-thumb" src={it.imageUrl} alt="" />
            ) : null}
            <span>{it.title}{it.variant ? ` · ${it.variant}` : ""} × {it.qty} <code>{it.productId}</code></span>
          </div>
        ))}
      </div>
      <div className="cc-card">
        <h2>Tracking (customers see this)</h2>
        <label className="cc-field">Stage
          <select value={stage} onChange={(e) => setStage(e.target.value as TrackingStage)}>
            {TRACKING_STAGES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
          </select>
        </label>
        <label className="cc-field">Tracking number<input value={num} onChange={(e) => setNum(e.target.value)} /></label>
        <label className="cc-field">Tracking link<input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" /></label>
        <div className="cc-actions">
          <button className="cc-btn cc-primary" onClick={async () => { try { await setOrderTracking(o.id, { stage, number: num, url }); setMsg("Saved."); } catch { setMsg("Could not save. Check you are signed in."); } }}>Save tracking</button>
          {msg ? <span className="cc-muted">{msg}</span> : null}
        </div>
      </div>
    </div>
  );
}

const tone = (s: OrderStatus) => (s === "paid" || s === "fulfilled" ? "ok" : s === "pending" ? "warn" : "bad");

export default function OrdersPage() {
  const { draft, privates } = useControl();
  const { orders, loading } = useOrders();
  const [openId, setOpenId] = useState<string | null>(null);
  if (!draft) return null;

  return (
    <>
      <div className="cc-head"><h1>Orders</h1><span className="cc-muted">{orders.length} order{orders.length === 1 ? "" : "s"}</span></div>
      <div className="cc-tablewrap">
        <table className="cc-table" style={{ minWidth: 980 }}>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Product</th><th>Product ID</th><th>Amount</th><th>Payment</th><th>Status</th><th>Found at (private)</th><th /></tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={8} className="cc-muted">Loading…</td></tr> : null}
            {orders.map((o) => {
              const src = privates.sources[o.productId]?.sourceUrl;
              return (
                <Fragment key={o.id}>
                <tr>
                  <td><b>{o.number}</b><div className="cc-muted" style={{ fontSize: 11 }}>{new Date(o.createdAt).toLocaleDateString()}</div></td>
                  <td>{o.customerName}<div className="cc-muted" style={{ fontSize: 11 }}>{o.email}</div></td>
                  <td>
                    <div className="cc-actions" style={{ flexWrap: "nowrap", alignItems: "center" }}>
                      {o.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img className="cc-thumb" src={o.imageUrl} alt="" />
                      ) : null}
                      {o.productTitle}
                    </div>
                  </td>
                  <td><code>{o.productId}</code></td>
                  <td>{formatMoney(o.amount)}</td>
                  <td>{o.method}</td>
                  <td>
                    <select className="cc-input" style={{ minHeight: 32, padding: "2px 8px" }} value={o.status} onChange={(e) => void setOrderStatus(o.id, e.target.value as OrderStatus)} aria-label="Order status">
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <span className={`cc-pill ${tone(o.status)}`} style={{ marginLeft: 6 }}>{o.status}</span>
                  </td>
                  <td>{src ? <a className="cc-link" href={src} target="_blank" rel="noreferrer">{src.replace(/^https?:\/\//, "").slice(0, 38)}</a> : <span className="cc-muted">Not set</span>}</td>
                  <td><button className="cc-btn cc-small" onClick={() => setOpenId(openId === o.id ? null : o.id)}>{openId === o.id ? "Close" : "Manage"}</button></td>
                </tr>
                {openId === o.id ? <tr key={o.id + "-m"}><td colSpan={9}><Manage o={o} /></td></tr> : null}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
