"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { useAnalytics, useOrders } from "@/lib/control/data";
import { formatBase as formatMoney } from "@/lib/currency/store";

export default function Overview() {
  const { draft, unpublished, lastPublished } = useControl();
  const { orders } = useOrders();
  const { events } = useAnalytics();
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  if (!draft) return null;

  const day = now - 86_400_000;
  const visits24 = events.filter((e) => e.type === "visit" && e.t > day).length;
  const clicks24 = events.filter((e) => e.type === "click" && e.t > day).length;
  const revenue = orders.filter((o) => o.status === "paid" || o.status === "fulfilled").reduce((s, o) => s + o.amount, 0);
  const pending = orders.filter((o) => o.status === "pending").length;

  return (
    <>
      <div className="cc-head">
        <h1>Home</h1>
        <span className="cc-muted">
          {unpublished ? "You have unpublished changes." : "The live site is up to date."}
          {lastPublished ? ` Last published ${new Date(lastPublished).toLocaleString()}.` : ""}
        </span>
      </div>

      <div className="cc-grid">
        <div className="cc-card cc-stat"><b>{formatMoney(revenue)}</b><span>Sales (paid)</span></div>
        <div className="cc-card cc-stat"><b>{orders.length}</b><span>Orders</span></div>
        <div className="cc-card cc-stat"><b>{pending}</b><span>Waiting for payment</span></div>
        <div className="cc-card cc-stat"><b>{visits24}</b><span>Visits, last 24 hours</span></div>
        <div className="cc-card cc-stat"><b>{clicks24}</b><span>Clicks, last 24 hours</span></div>
        <div className="cc-card cc-stat"><b>{draft.products.length}</b><span>Products</span></div>
      </div>

      <div className="cc-grid2">
        <div className="cc-card">
          <h2>Quick actions</h2>
          <div className="cc-actions">
            <Link href="/control-center/products/new" className="cc-btn cc-primary">+ Add product</Link>
            <Link href="/control-center/marketing" className="cc-btn">Add a promo or countdown</Link>
            <Link href="/control-center/payments" className="cc-btn">Payment methods</Link>
          </div>
        </div>
        <div className="cc-card">
          <h2>How publishing works</h2>
          <p className="cc-muted">Everything you change is saved automatically as a draft, even if you close this page. Nothing reaches your customers until you press <b>Publish to live site</b>.</p>
        </div>
      </div>
    </>
  );
}
