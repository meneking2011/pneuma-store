import { TRACKING_STAGES, type AdminOrder } from "../../lib/control/types";

/** A step-by-step tracking timeline for one order. */
export default function OrderTracking({ order }: { order: AdminOrder }) {
  const stage = order.trackingStage ?? "placed";
  const reached = TRACKING_STAGES.findIndex((s) => s.id === stage);
  const paid = order.status === "paid" || order.status === "fulfilled";

  if (order.status === "cancelled") return <p className="trk-cancelled">This order was cancelled.</p>;

  return (
    <div>
      <ol className="trk">
        <li className="done"><b>Order placed</b></li>
        <li className={paid ? "done" : "now"}><b>{paid ? "Payment confirmed" : "Waiting for payment"}</b></li>
        {TRACKING_STAGES.slice(1).map((s, i) => {
          const idx = i + 1;
          const state = !paid ? "todo" : idx < reached ? "done" : idx === reached ? "now" : "todo";
          return <li key={s.id} className={state}><b>{s.label}</b>{s.id === "shipped" && order.trackingNumber ? <small>Tracking no. {order.trackingNumber}</small> : null}</li>;
        })}
      </ol>
      {order.trackingUrl ? <a className="trk-link" href={order.trackingUrl} target="_blank" rel="noreferrer">Track with the carrier ↗</a> : null}
    </div>
  );
}
