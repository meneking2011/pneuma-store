"use client";

import { useControl } from "@/lib/control/ControlProvider";
import { setOrderStatus, useOrders } from "@/lib/control/data";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/control/types";
import { formatMoney } from "@/lib/catalog/helpers";

const tone = (s: OrderStatus) => (s === "paid" || s === "fulfilled" ? "ok" : s === "pending" ? "warn" : "bad");

export default function OrdersPage() {
  const { draft, privates } = useControl();
  const { orders, demo, loading } = useOrders(draft?.products ?? []);
  if (!draft) return null;

  return (
    <>
      <div className="cc-head"><h1>Orders</h1><span className="cc-muted">{orders.length} order{orders.length === 1 ? "" : "s"}</span></div>
      {demo ? <p className="cc-demo">Demo orders. Real orders appear here once checkout is connected and customers pay.</p> : null}
      <div className="cc-tablewrap">
        <table className="cc-table" style={{ minWidth: 900 }}>
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Product</th><th>Product ID</th><th>Amount</th><th>Payment</th><th>Status</th><th>Found at (private)</th></tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={8} className="cc-muted">Loading…</td></tr> : null}
            {orders.map((o) => {
              const src = privates.sources[o.productId]?.sourceUrl;
              return (
                <tr key={o.id}>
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
                    <select className="cc-input" style={{ minHeight: 32, padding: "2px 8px" }} value={o.status} onChange={(e) => void setOrderStatus(o.id, e.target.value as OrderStatus)} disabled={demo} aria-label="Order status">
                      {ORDER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <span className={`cc-pill ${tone(o.status)}`} style={{ marginLeft: 6 }}>{o.status}</span>
                  </td>
                  <td>{src ? <a className="cc-link" href={src} target="_blank" rel="noreferrer">{src.replace(/^https?:\/\//, "").slice(0, 38)}</a> : <span className="cc-muted">Not set</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
