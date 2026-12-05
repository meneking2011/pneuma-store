"use client";

import { useEffect, useState } from "react";
import { collection, doc, onSnapshot, query, updateDoc, where } from "firebase/firestore";
import { useControl } from "@/lib/control/ControlProvider";
import { db } from "@/lib/firebase/controlClient";
import { newId } from "@/lib/control/types";

export default function ReviewsPage() {
  const { draft, edit } = useControl();
  const [pending, setPending] = useState<{ id: string; name: string; rating: number; body: string; createdAt?: number }[]>([]);
  const [note, setNote] = useState("");
  useEffect(() => {
    if (!db) return;
    return onSnapshot(
      query(collection(db, "reviews"), where("status", "==", "pending")),
      (s) => setPending(s.docs.map((d) => ({ id: d.id, ...(d.data() as { name: string; rating: number; body: string; createdAt?: number }) })).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))),
      () => undefined,
    );
  }, []);
  if (!draft) return null;
  const approve = async (r: (typeof pending)[number]) => {
    edit((d) => ({ ...d, reviews: [...d.reviews, { id: `r-${r.id}`, name: r.name, rating: r.rating, body: r.body }] }));
    if (db) await updateDoc(doc(db, "reviews", r.id), { status: "approved" }).catch(() => undefined);
    setNote("Approved and added to the list below. Press Publish at the top to show it on the live site.");
  };
  const reject = async (r: (typeof pending)[number]) => {
    if (db) await updateDoc(doc(db, "reviews", r.id), { status: "rejected" }).catch(() => undefined);
  };
  const update = (id: string, patch: Partial<(typeof draft.reviews)[number]>) =>
    edit((d) => ({ ...d, reviews: d.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  return (
    <>
      <div className="cc-head">
        <h1>Reviews</h1>
        <button className="cc-btn cc-primary" onClick={() => edit((d) => ({ ...d, reviews: [...d.reviews, { id: newId("r"), name: "", rating: 5, body: "" }] }))}>+ Add review</button>
      </div>
      <p className="cc-muted">These appear in the “Inside the reviews” part of the home page. Only add real customer words.</p>
      <h2 style={{ margin: "18px 0 8px" }}>Waiting for your approval ({pending.length})</h2>
      <p className="cc-muted">Customers who have paid are asked to leave a review. Approve the ones you want on the site.</p>
      {note ? <p className="cc-muted" role="status">{note}</p> : null}
      <div className="cc-list">
        {pending.length === 0 ? <div className="cc-card cc-muted">No new reviews waiting.</div> : null}
        {pending.map((r) => (
          <div className="cc-item" key={r.id}>
            <b>{r.name}</b> <span>{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span> <span className="cc-muted">Order {r.id}</span>
            <p>{r.body}</p>
            <div className="cc-actions">
              <button className="cc-btn cc-primary cc-small" onClick={() => void approve(r)}>Approve</button>
              <button className="cc-btn cc-small cc-danger" onClick={() => void reject(r)}>Reject</button>
            </div>
          </div>
        ))}
      </div>
      <h2 style={{ margin: "22px 0 8px" }}>Reviews on the site</h2>
      <div className="cc-list">
        {draft.reviews.map((r) => (
          <div className="cc-item" key={r.id}>
            <div className="cc-row">
              <label className="cc-field">Name<input value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} /></label>
              <label className="cc-field">Stars (1 to 5)<input type="number" min="1" max="5" value={r.rating} onChange={(e) => update(r.id, { rating: Math.max(1, Math.min(5, Number(e.target.value) || 5)) })} /></label>
            </div>
            <label className="cc-field">Review<textarea value={r.body} onChange={(e) => update(r.id, { body: e.target.value })} /></label>
            <div><button className="cc-btn cc-small cc-danger" onClick={() => edit((d) => ({ ...d, reviews: d.reviews.filter((x) => x.id !== r.id) }))}>Delete</button></div>
          </div>
        ))}
        {draft.reviews.length === 0 ? <div className="cc-card cc-muted">No reviews yet.</div> : null}
      </div>
    </>
  );
}
