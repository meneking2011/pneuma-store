"use client";

import { useState, type FormEvent } from "react";

/** Asks a customer who has paid to leave a review. It is sent to the store owner for approval before it appears on the site. */
export default function ReviewPrompt({ order, proof, defaultName = "" }: { order: string; proof: string; defaultName?: string }) {
  const key = `pneuma.reviewed.${order}`;
  const [done, setDone] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState(defaultName);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!order || !proof) return null;
  if (done) return <p className="co-secure">Thank you! Your review was sent and will appear once it is approved.</p>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/review", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order, proof, name, rating, body: text }) });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error || "Reviews are unavailable right now. Please try again later.");
      try {
        localStorage.setItem(key, "1");
      } catch {
        /* ignore */
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    }
    setBusy(false);
  };

  if (!open) return <button type="button" className="btn-glass" onClick={() => setOpen(true)}>★ Leave a review</button>;
  return (
    <form className="aff-form glass" style={{ padding: 16, borderRadius: 16, textAlign: "left", maxWidth: 420, width: "100%" }} onSubmit={submit}>
      <b>How was your order?</b>
      <div role="radiogroup" aria-label="Stars" style={{ display: "flex", gap: 6, fontSize: 28 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} style={{ background: "none", border: 0, cursor: "pointer", color: n <= rating ? "#facc15" : "rgba(255,255,255,0.3)", fontSize: "inherit" }}>★</button>
        ))}
      </div>
      <label>Your name<input value={name} onChange={(e) => setName(e.target.value)} required maxLength={60} /></label>
      <label>Your review<textarea value={text} onChange={(e) => setText(e.target.value)} required minLength={10} maxLength={600} rows={4} style={{ padding: 11, borderRadius: 10, border: "1px solid rgba(255,255,255,0.2)", background: "rgba(255,255,255,0.06)", color: "inherit", font: "inherit" }} /></label>
      {error ? <p className="aff-error" role="alert">{error}</p> : null}
      <button className="btn-glass btn-strong" disabled={busy}>{busy ? "Sending…" : "Send review"}</button>
    </form>
  );
}
