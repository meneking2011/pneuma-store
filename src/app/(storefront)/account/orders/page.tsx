"use client";

import Link from "next/link";
import { useState } from "react";
import { useCustomer } from "@/components/store/CustomerProvider";
import ReviewPrompt from "@/components/store/ReviewPrompt";
import OrderTracking from "@/components/store/OrderTracking";
import { useMyOrders } from "@/lib/customer/orders";
import MarkSeen from "@/components/store/MarkSeen";
import { useCurrency } from "@/lib/currency/store";

export default function MyOrdersPage() {
  const c = useCustomer();
  const { format: formatMoney } = useCurrency();
  const { orders, loading } = useMyOrders(c.user?.uid);
  const [tab, setTab] = useState<"open" | "past">("open");

  if (!c.ready) return <p className="inner-note">Loading…</p>;
  if (!c.user) {
    return (
      <div className="empty glass">
        <h3>Sign in to track your orders</h3>
        <p>Placed an order as a guest? Use your Order ID and Tracking ID from the email.</p>
        <Link href="/track" className="btn-glass">Find an order</Link>
        <button className="btn-glass btn-strong" onClick={() => c.openAuth("/account/orders")}>Sign in</button>
      </div>
    );
  }

  const open = orders.filter((o) => o.status !== "cancelled" && o.trackingStage !== "delivered");
  const past = orders.filter((o) => o.status === "cancelled" || o.trackingStage === "delivered");
  const list = tab === "open" ? open : past;

  return (
    <>
      <MarkSeen kind="orders" />
      <div className="chips" role="group" aria-label="Orders">
        <button type="button" aria-pressed={tab === "open"} onClick={() => setTab("open")}>Pending ({open.length})</button>
        <button type="button" aria-pressed={tab === "past"} onClick={() => setTab("past")}>Past orders ({past.length})</button>
      </div>
      {loading ? <p className="inner-note">Loading your orders…</p> : null}
      {!loading && list.length === 0 ? (
        <div className="empty glass">
          <h3>{tab === "open" ? "No pending orders" : "No past orders"}</h3>
          <p>{tab === "open" ? "When you place an order, you can follow it here." : "Delivered and cancelled orders appear here."}</p>
          <Link href="/shop" className="btn-glass">Browse the shop</Link>
        </div>
      ) : null}
      <p className="inner-note">Ordered as a guest or from another device? <Link href="/track">Find an order with its IDs</Link>.</p>
      <div className="ord-list">
        {list.map((o) => (
          <article className="ord glass" key={o.id}>
            <header>
              <div><b>Order ID {o.number}</b><span>{o.trackingId ? `Tracking ID ${o.trackingId} · ` : ""}{new Date(o.createdAt).toLocaleDateString()}</span></div>
              <b>{formatMoney(o.amount)}</b>
            </header>
            <div className="ord-items">
              {(o.items ?? []).map((it) => (
                <div key={it.productId + (it.variant ?? "")}>
                  {it.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={it.imageUrl} alt="" />
                  ) : null}
                  <span>{it.title}{it.variant ? ` · ${it.variant}` : ""} × {it.qty}</span>
                </div>
              ))}
            </div>
            <OrderTracking order={o} />
            {(o.status === "paid" || o.status === "fulfilled") && o.trackingId ? <ReviewPrompt order={o.number} proof={o.trackingId} defaultName={c.user?.displayName ?? ""} /> : null}
          </article>
        ))}
      </div>
    </>
  );
}
