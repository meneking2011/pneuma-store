"use client";

import { useEffect, useMemo, useState } from "react";
import { resetAnalytics, useAnalytics } from "@/lib/control/data";
import { readDevice, type DeviceInfo } from "@/lib/analytics/device";

const RANGES: { id: string; label: string; ms: number }[] = [
  { id: "24h", label: "24 hours", ms: 86_400_000 },
  { id: "7d", label: "7 days", ms: 7 * 86_400_000 },
  { id: "30d", label: "30 days", ms: 30 * 86_400_000 },
  { id: "all", label: "All", ms: Infinity },
];

const top = (map: Map<string, number>, n = 8) => [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

export default function AnalyticsPage() {
  const { events, loading, capped } = useAnalytics();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [ignoreMe, setIgnoreMe] = useState(false);
  const [range, setRange] = useState("7d");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setNow(Date.now());
      try {
        setIgnoreMe(localStorage.getItem("pneuma.notrack") === "1");
      } catch {
        /* storage blocked */
      }
    }, 0);
    const tick = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(tick);
    };
  }, []);

  const toggleIgnore = () => {
    try {
      localStorage.setItem("pneuma.notrack", ignoreMe ? "0" : "1");
      setIgnoreMe(!ignoreMe);
    } catch {
      setMessage("This browser blocks storage, so the setting cannot be saved.");
    }
  };

  const reset = async () => {
    if (!window.confirm("Delete ALL analytics for good? This cannot be undone.")) return;
    setBusy(true);
    setMessage("");
    try {
      await resetAnalytics();
      setMessage("Analytics reset. Counting starts again from zero.");
    } catch {
      setMessage("Could not delete. Publish the new Firestore rules first, then try again.");
    }
    setBusy(false);
  };

  const data = useMemo(() => {
    const ms = RANGES.find((r) => r.id === range)?.ms ?? Infinity;
    const cutoff = now - ms;
    const inRange = events.filter((e) => e.t >= cutoff);
    const cache = new Map<string, DeviceInfo>();
    const info = (ua: string) => {
      let d = cache.get(ua);
      if (!d) cache.set(ua, (d = readDevice(ua)));
      return d;
    };
    // The main numbers count people only. AI tools and bots are counted separately.
    const list = inRange.filter((e) => info(e.ua).kind === "person");
    const machines = inRange.filter((e) => info(e.ua).kind !== "person");

    const robots = new Map<string, { name: string; kind: string; visits: number; last: number }>();
    machines.forEach((e) => {
      if (e.type !== "visit") return;
      const d = info(e.ua);
      const row = robots.get(d.name) ?? { name: d.name, kind: d.kind === "ai" ? "AI" : "Bot", visits: 0, last: 0 };
      row.visits += 1;
      row.last = Math.max(row.last, e.t);
      robots.set(d.name, row);
    });

    const deviceRows = new Map<string, { id: string; d: DeviceInfo; country: string; visits: number; clicks: number; last: number }>();
    list.forEach((e) => {
      const id = e.deviceId || `${e.ip} ${e.ua}`;
      const row = deviceRows.get(id) ?? { id, d: info(e.ua), country: e.country, visits: 0, clicks: 0, last: 0 };
      if (e.type === "visit") row.visits += 1;
      else row.clicks += 1;
      if (e.t >= row.last) {
        row.last = e.t;
        row.d = info(e.ua);
      }
      deviceRows.set(id, row);
    });
    const types = new Map<string, number>();
    const systems = new Map<string, number>();
    const browsers = new Map<string, number>();
    deviceRows.forEach(({ d }) => {
      types.set(d.type, (types.get(d.type) ?? 0) + 1);
      systems.set(d.os, (systems.get(d.os) ?? 0) + 1);
      browsers.set(d.browser, (browsers.get(d.browser) ?? 0) + 1);
    });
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

    const pages = new Map<string, number>();
    visits.forEach((e) => pages.set(e.path, (pages.get(e.path) ?? 0) + 1));
    const labels = new Map<string, number>();
    clicks.forEach((e) => labels.set(e.label || "page", (labels.get(e.label || "page") ?? 0) + 1));

    return {
      visits: visits.length,
      clicks: clicks.length,
      uniqueIps: perIp.size,
      uniqueDevices: deviceRows.size,
      aiVisits: [...robots.values()].filter((r) => r.kind === "AI").reduce((a, r) => a + r.visits, 0),
      botVisits: [...robots.values()].filter((r) => r.kind === "Bot").reduce((a, r) => a + r.visits, 0),
      robots: [...robots.values()].sort((a, b) => b.visits - a.visits),
      deviceRows: [...deviceRows.values()].sort((a, b) => b.last - a.last).slice(0, 100),
      types: top(types),
      systems: top(systems),
      browsers: top(browsers),
      ips: [...perIp.values()].sort((a, b) => b.visits + b.clicks - (a.visits + a.clicks)),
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
          <button className="cc-btn cc-small" onClick={reset} disabled={busy}>{busy ? "Deleting…" : "Reset analytics"}</button>
        </div>
      </div>
      {loading ? <p className="cc-muted">Loading…</p> : null}
      {message ? <p className="cc-muted">{message}</p> : null}
      {capped ? <p className="cc-muted">Showing the newest 3,000 records only. Older activity is not in these totals.</p> : null}
      <label className="cc-muted"><input type="checkbox" checked={ignoreMe} onChange={toggleIgnore} /> Don’t count visits from this device</label>

      <div className="cc-grid">
        <div className="cc-card cc-stat"><b>{data.visits}</b><span>Page visits (every visit counts)</span></div>
        <div className="cc-card cc-stat"><b>{data.clicks}</b><span>Clicks</span></div>
        <div className="cc-card cc-stat"><b>{data.uniqueIps}</b><span>Different IP addresses</span></div>
        <div className="cc-card cc-stat"><b>{data.uniqueDevices}</b><span>Different devices</span></div>
        <div className="cc-card cc-stat"><b>{data.aiVisits}</b><span>AI visits (not in the totals above)</span></div>
        <div className="cc-card cc-stat"><b>{data.botVisits}</b><span>Bot visits (not in the totals above)</span></div>
      </div>

      <h2>Each device</h2>
      <div className="cc-tablewrap">
        <table className="cc-table">
          <thead><tr><th>Device</th><th>System</th><th>Browser</th><th>Screen</th><th>Country</th><th>Visits</th><th>Clicks</th><th>Last seen</th></tr></thead>
          <tbody>
            {data.deviceRows.map((r) => (
              <tr key={r.id}><td>{r.d.model || r.d.type} <code>{r.id.slice(0, 6)}</code></td><td>{r.d.os}</td><td>{r.d.browser}</td><td>{r.d.screen || "—"}</td><td>{r.country || "—"}</td><td>{r.visits}</td><td>{r.clicks}</td><td>{new Date(r.last).toLocaleString()}</td></tr>
            ))}
            {data.deviceRows.length === 0 ? <tr><td colSpan={8} className="cc-muted">No activity in this period.</td></tr> : null}
          </tbody>
        </table>
      </div>

      <h2>AI tools and bots</h2>
      <div className="cc-tablewrap">
        <table className="cc-table">
          <thead><tr><th>Name</th><th>Kind</th><th>Visits</th><th>Last seen</th></tr></thead>
          <tbody>
            {data.robots.map((r) => (
              <tr key={r.name}><td>{r.name}</td><td>{r.kind}</td><td>{r.visits}</td><td>{new Date(r.last).toLocaleString()}</td></tr>
            ))}
            {data.robots.length === 0 ? <tr><td colSpan={4} className="cc-muted">None seen in this period.</td></tr> : null}
          </tbody>
        </table>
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
          <h2>Device types</h2>
          {data.types.map(([name, n]) => <div key={name} className="cc-actions" style={{ justifyContent: "space-between" }}><span>{name}</span><b>{n}</b></div>)}
        </div>
        <div className="cc-card">
          <h2>Systems</h2>
          {data.systems.map(([name, n]) => <div key={name} className="cc-actions" style={{ justifyContent: "space-between" }}><span>{name}</span><b>{n}</b></div>)}
        </div>
        <div className="cc-card">
          <h2>Browsers</h2>
          {data.browsers.map(([name, n]) => <div key={name} className="cc-actions" style={{ justifyContent: "space-between" }}><span>{name}</span><b>{n}</b></div>)}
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
