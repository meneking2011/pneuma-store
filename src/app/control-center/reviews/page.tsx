"use client";

import { useControl } from "@/lib/control/ControlProvider";
import { newId } from "@/lib/control/types";

export default function ReviewsPage() {
  const { draft, edit } = useControl();
  if (!draft) return null;
  const update = (id: string, patch: Partial<(typeof draft.reviews)[number]>) =>
    edit((d) => ({ ...d, reviews: d.reviews.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));

  return (
    <>
      <div className="cc-head">
        <h1>Reviews</h1>
        <button className="cc-btn cc-primary" onClick={() => edit((d) => ({ ...d, reviews: [...d.reviews, { id: newId("r"), name: "", rating: 5, body: "" }] }))}>+ Add review</button>
      </div>
      <p className="cc-muted">These appear in the “Inside the reviews” part of the home page. Until you publish some, the store shows clearly marked demo reviews. Only add real customer words.</p>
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
        {draft.reviews.length === 0 ? <div className="cc-card cc-muted">No reviews yet. The store is showing demo reviews.</div> : null}
      </div>
    </>
  );
}
