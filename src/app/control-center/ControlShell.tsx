"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import ControlProvider, { useControl } from "@/lib/control/ControlProvider";

const NAV: { href: string; label: string; icon: string }[] = [
  { href: "/control-center", label: "Home", icon: "◧" },
  { href: "/control-center/orders", label: "Orders", icon: "▤" },
  { href: "/control-center/products", label: "Products", icon: "◈" },
  { href: "/control-center/categories", label: "Categories", icon: "☰" },
  { href: "/control-center/customers", label: "Customers", icon: "☺" },
  { href: "/control-center/analytics", label: "Analytics", icon: "▲" },
  { href: "/control-center/marketing", label: "Marketing", icon: "✦" },
  { href: "/control-center/reviews", label: "Reviews", icon: "★" },
  { href: "/control-center/payments", label: "Payments", icon: "◉" },
  { href: "/control-center/settings", label: "Settings", icon: "⚙" },
];

function SignIn() {
  const { signIn } = useControl();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError((await signIn(email, password)) ?? "");
    setBusy(false);
  };

  return (
    <div className="cc-center">
      <form className="cc-card cc-login" onSubmit={submit}>
        <h1>Control Center</h1>
        <p className="cc-muted">Sign in to manage the store.</p>
        <label className="cc-field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        <label className="cc-field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
        {error ? <p className="cc-error" role="alert">{error}</p> : null}
        <button className="cc-btn cc-primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </div>
  );
}

function NotAdmin() {
  const { user, logOut } = useControl();
  return (
    <div className="cc-center">
      <div className="cc-card cc-login">
        <h1>Almost there</h1>
        <p>You are signed in as <b>{user?.email}</b>, but this account is not an admin yet.</p>
        <ol className="cc-steps">
          <li>Open the Firebase console → Firestore Database.</li>
          <li>Create a collection called <code>admins</code>.</li>
          <li>Add a document whose ID is exactly this user ID: <code className="cc-copy">{user?.uid}</code></li>
          <li>Give it any field (for example <code>role</code> = <code>owner</code>), save, then reload this page.</li>
        </ol>
        <button className="cc-btn" onClick={() => void logOut()}>Sign out</button>
      </div>
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const c = useControl();
  const [msg, setMsg] = useState("");
  const [open, setOpen] = useState(false);

  const status =
    c.saveState === "saving"
      ? "Saving…"
      : c.saveState === "error"
        ? "Not saved"
        : c.unpublished
          ? "Saved · unpublished changes"
          : "Saved · live site is up to date";

  const doPublish = async () => {
    setMsg("");
    const err = await c.publish();
    setMsg(err ? err : "Published. The live site now shows your changes.");
  };

  return (
    <div className="cc">
      <aside className={`cc-side${open ? " open" : ""}`}>
        <div className="cc-brand">✳ PNEUMA <small>Control Center</small></div>
        <nav>
          {NAV.map((n) => {
            const on = n.href === "/control-center" ? pathname === n.href : pathname.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={on ? "on" : ""} onClick={() => setOpen(false)}>
                <span aria-hidden="true">{n.icon}</span> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="cc-side-foot">
          <Link href="/" target="_blank">View store ↗</Link>
          {c.user ? <button onClick={() => void c.logOut()}>Sign out</button> : null}
        </div>
      </aside>

      <div className="cc-main">
        <header className="cc-top">
          <button className="cc-burger" onClick={() => setOpen((o) => !o)} aria-label="Menu">☰</button>
          <div className={`cc-status${c.saveState === "error" ? " bad" : c.unpublished ? " warn" : ""}`}>
            <i /> {status}
          </div>
          <button className="cc-btn cc-primary" onClick={() => void doPublish()} disabled={c.publishing || !c.unpublished || !c.canPublish} title={c.canPublish ? "" : "Connect Firebase and sign in to publish"}>
            {c.publishing ? "Publishing…" : "Publish to live site"}
          </button>
        </header>
        {c.access === "local" ? (
          <p className="cc-banner">Preview mode: Firebase is not connected, so changes are saved in this browser only and cannot be published yet.</p>
        ) : null}
        {c.saveState === "error" ? <p className="cc-banner bad">{c.saveError}</p> : null}
        {msg ? <p className="cc-banner ok" onClick={() => setMsg("")}>{msg}</p> : null}
        <main className="cc-page">{c.draft ? children : <p className="cc-muted">Loading your store…</p>}</main>
      </div>
    </div>
  );
}

function Gate({ children }: { children: ReactNode }) {
  const { access } = useControl();
  if (access === "loading") return <div className="cc-center"><p className="cc-muted">Loading…</p></div>;
  if (access === "signedout") return <SignIn />;
  if (access === "notadmin") return <NotAdmin />;
  return <Frame>{children}</Frame>;
}

export default function ControlShell({ children }: { children: ReactNode }) {
  return (
    <ControlProvider>
      <Gate>{children}</Gate>
    </ControlProvider>
  );
}
