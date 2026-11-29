"use client";

import { useEffect, useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import { newId } from "@/lib/control/types";
import { formatCountdown, remainingMs, type Promo } from "@/lib/catalog/live";

const toLocalInput = (iso?: string) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : undefined);

type Mode = "none" | "fixed" | "loop";
const modeOf = (p: Promo): Mode => (p.loop ? "loop" : p.countdownTo ? "fixed" : "none");

export default function MarketingPage() {
  const { draft, edit } = useControl();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!draft) return null;

  const update = (id: string, patch: Partial<Promo>) => edit((d) => ({ ...d, promos: d.promos.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));
  const setMode = (p: Promo, mode: Mode) => {
    if (mode === "none") update(p.id, { loop: false, countdownTo: undefined });
    if (mode === "fixed") update(p.id, { loop: false, countdownTo: p.countdownTo ?? new Date(Date.now() + 3 * 86_400_000).toISOString() });
    if (mode === "loop") update(p.id, { loop: true, loopHours: p.loopHours > 0 ? p.loopHours : 24, loopStart: p.loopStart ?? new Date().toISOString() });
  };

  return (
    <>
      <div className="cc-head">
        <h1>Marketing</h1>
        <button className="cc-btn cc-primary" onClick={() => edit((d) => ({ ...d, promos: [...d.promos, { id: newId("promo"), message: "", active: true, loop: false, loopHours: 24 }] }))}>+ New message</button>
      </div>
      <p className="cc-muted">Messages appear in a banner at the top of the store. Add a countdown for a sale, or loop it so it restarts by itself (for example every 24 hours). With several active messages, they rotate.</p>

      <div className="cc-list">
        {draft.promos.length === 0 ? <div className="cc-card cc-muted">No messages yet.</div> : null}
        {draft.promos.map((p) => {
          const mode = modeOf(p);
          const left = remainingMs(p, now);
          return (
            <div className="cc-item" key={p.id}>
              <label className="cc-field">Message<input value={p.message} onChange={(e) => update(p.id, { message: e.target.value })} placeholder="e.g. 20% off everything this weekend" /></label>
              <div className="cc-row">
                <label className="cc-field">Link (optional)<input value={p.link ?? ""} onChange={(e) => update(p.id, { link: e.target.value || undefined })} placeholder="/shop" /></label>
                <label className="cc-field">Countdown
                  <select value={mode} onChange={(e) => setMode(p, e.target.value as Mode)}>
                    <option value="none">No countdown</option>
                    <option value="fixed">Counts down to a date</option>
                    <option value="loop">Loops (restarts automatically)</option>
                  </select>
                </label>
                {mode === "fixed" ? (
                  <label className="cc-field">Ends at<input type="datetime-local" value={toLocalInput(p.countdownTo)} onChange={(e) => update(p.id, { countdownTo: fromLocalInput(e.target.value) })} /></label>
                ) : null}
                {mode === "loop" ? (
                  <>
                    <label className="cc-field">Repeats every (hours)<input type="number" min="1" step="1" value={p.loopHours} onChange={(e) => update(p.id, { loopHours: Math.max(1, Number(e.target.value) || 24) })} /></label>
                    <label className="cc-field">First cycle starts<input type="datetime-local" value={toLocalInput(p.loopStart)} onChange={(e) => update(p.id, { loopStart: fromLocalInput(e.target.value) })} /></label>
                  </>
                ) : null}
              </div>
              <div className="cc-actions" style={{ justifyContent: "space-between", alignItems: "center" }}>
                <label className="cc-check"><input type="checkbox" checked={p.active} onChange={(e) => update(p.id, { active: e.target.checked })} /> Active</label>
                <span className="cc-muted">Preview: {p.message || "…"} {left !== null ? <b>{left > 0 ? formatCountdown(left) : "ended"}</b> : null}</span>
                <button className="cc-btn cc-small cc-danger" onClick={() => edit((d) => ({ ...d, promos: d.promos.filter((x) => x.id !== p.id) }))}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
