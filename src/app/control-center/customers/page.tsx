"use client";

import { useControl } from "@/lib/control/ControlProvider";
import { useOrders } from "@/lib/control/data";
import { formatMoney } from "@/lib/catalog/helpers";

export default function CustomersPage() {
  const { draft } = useControl();
  const { orders, demo } = useOrders(draft?.products ?? []);
  if (!draft) return null;

  const byEmail = new Map<string, { name: string; email: string; orders: number; spent: number; last: number }>();
  orders.forEach((o) => {
    const key = o.email || o.customerName;
    const cur = byEmail.get(key) ?? { name: o.customerName, email: o.email, orders: 0, spent: 0, last: 0 };
    cur.orders += 1;
    if (o.status === "paid" || o.status === "fulfilled") cur.spent += o.amount;
    cur.last = Math.max(cur.last, o.createdAt);
    byEmail.set(key, cur);
  });
  const rows = [...byEmail.values()].sort((a, b) => b.last - a.last);

  return (
    <>
      <div className="cc-head"><h1>Customers</h1><span className="cc-muted">{rows.length}</span></div>
      {demo ? <p className="cc-demo">Demo customers, built from the demo orders.</p> : null}
      <div className="cc-tablewrap">
        <table className="cc-table">
          <thead><tr><th>Name</th><th>Email</th><th>Orders</th><th>Spent</th><th>Last order</th></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.email || c.name}><td>{c.name}</td><td>{c.email}</td><td>{c.orders}</td><td>{formatMoney(c.spent)}</td><td>{new Date(c.last).toLocaleDateString()}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
