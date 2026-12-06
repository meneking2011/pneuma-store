"use client";

import { useEffect, useMemo, useState } from "react";
import { useAnalytics } from "@/lib/control/data";

const RANGES: { id: string; label: string; ms: number }[] = [
  { id: "24h", label: "24 hours", ms: 86_400_000 },
  { id: "7d", label: "7 days", ms: 7 * 86_400_000 },
  { id: "30d", label: "30 days", ms: 30 * 86_400_000 },
  { id: "all", label: "All", ms: Infinity },
];

const top = (map: Map<string, number>, n = 8) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

export default function AnalyticsPage() {
  const { events, loading } = useAnalytics();
  const [range, setRange] = useState("7d");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setNow(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const data = useMemo(() => {
    const ms = RANGES.find((r) => r.id === range)?.ms ?? Infinity;
    const cutoff = now - ms;
    const list = events.filter((e) => e.t >= cutoff);
    const visits = list.filter((e) => e.type === "visit");
    const clicks = list.filter((e) => e.type === "click");

    const perIp = new Map<string, { ip: string; country: string; visits: number; clicks: number; devices: Set<string>; last: number }>();
    list.forEach((e) => {
      const row = perIp.get(e.ip) ?? { ip: e.ip, country: e.country, visits: 0, clicks: 0, devices: new Set<string>(), last: 0 };
      if (e.type === "visit") row.visits += 1;
      else row.clicks += 1;
      if (e.deviceId) row.devices.add(e.deviceId);
      row.last = Math.max(row.last, e.t);
      perIp.set(e.ip, row);
    });

    const perDevice = new Map<string, number>();
    visits.forEach((e) => perDevice.set(e.deviceId || "unknown", (perDevice.get(e.deviceId || "unknown") ?? 0) + 1));
    const pages = new Map<string, number>();
    visits.forEach((e) => pages.set(e.path, (pages.get(e.path) ?? 0) + 1));
    const labels = new Map<string, number>();
    clicks.forEach((e) => labels.set(e.label || "page", (labels.get(e.label || "page") ?? 0) + 1));

    return {
      visits: visits.length,
      clicks: clicks.length,
      uniqueIps: perIp.size,
      uniqueDevices: perDevice.size,
      ips: [...perIp.values()].sort((a, b) => b.visits + b.clicks - (a.visits + a.clicks)),
      devices: top(perDevice, 8),
      pages: top(pages),
      labels: top(labels),
      recent: [...list].sort((a, b) => b.t - a.t).slice(0, 25),
    };
  }, [events, now, range]);

  return (
    <>
      <div className="cc-head">
        <h1>Analytics</h1>
        <div className="cc-actions">
          {RANGES.map((r) => (
            <button key={r.id} className={`cc-btn cc-small${range === r.id ? " cc-primary" : ""}`} onClick={() => setRange(r.id)}>{r.label}</button>
          ))}
        </div>
      </div>
      {loading ? <p className="cc-muted">Loading…</p> : null}

      <div className="cc-grid">
        <div className="cc-card cc-stat"><b>{data.visits}</b><span>Page visits (every visit counts)</span></div>
        <div className="cc-card cc-stat"><b>{data.clicks}</b><span>Clicks</span></div>
        <div className="cc-card cc-stat"><b>{data.uniqueIps}</b><span>Different IP addresses</span></div>
        <div className="cc-card cc-stat"><b>{data.uniqueDevices}</b><span>Different devices</span></div>
      </div>

      <h2>Visits per IP address</h2>
      <div className="cc-tablewrap">
        <table className="cc-table">
          <thead><tr><th>IP address</th><th>Country</th><th>Visits</th><th>Clicks</th><th>Devices</th><th>Last seen</th></tr></thead>
          <tbody>
            {data.ips.map((r) => (
              <tr key={r.ip}><td><code>{r.ip}</code></td><td>{r.country || "—"}</td><td>{r.visits}</td><td>{r.clicks}</td><td>{r.devices.size}</td><td>{new Date(r.last).toLocaleString()}</td></tr>
            ))}
            {data.ips.length === 0 ? <tr><td colSpan={6} className="cc-muted">No activity in this period.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <div className="cc-grid2">
        <div className="cc-card">
          <h2>Repeat visits per device</h2>
          <p className="cc-muted">The same device visiting again counts again.</p>
          {data.devices.map(([id, n]) => <div key={id} className="cc-actions" style={{ justifyContent: "space-between" }}><code>{id.slice(0, 14)}</code><b>{n}</b></div>)}
        </div>
        <div className="cc-card">
          <h2>Top pages</h2>
          {data.pages.map(([path, n]) => <div key={path} className="cc-actions" style={{ justifyContent: "space-between" }}><span>{path}</span><b>{n}</b></div>)}
        </div>
        <div className="cc-card">
          <h2>What people click</h2>
          {data.labels.map(([label, n]) => <div key={label} className="cc-actions" style={{ justifyContent: "space-between" }}><span>{label}</span><b>{n}</b></div>)}
        </div>
        <div className="cc-card">
          <h2>Latest activity</h2>
          {data.recent.map((e, i) => (
            <div key={i} className="cc-muted" style={{ fontSize: 12 }}>
              {new Date(e.t).toLocaleTimeString()} · {e.type === "visit" ? "visited" : `clicked “${e.label || "page"}” on`} {e.path} · {e.ip}
            </div>
          ))}
        </div>
      </div>
      <p className="cc-muted">IP addresses count as personal data in some countries. Mention analytics in your privacy policy.</p>
    </>
  );
}
