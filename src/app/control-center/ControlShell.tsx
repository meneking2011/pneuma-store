"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useState, type FormEvent, type ReactNode } from "react";
import ControlProvider, { useControl } from "@/lib/control/ControlProvider";
import { isOwnerEmail } from "@/lib/control/owner";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import Brand from "@/components/store/Brand";
import StoreProvider from "@/components/store/StoreProvider";

const NAV: { href: string; label: string; icon: string }[] = [
  { href: "/control-center", label: "Home", icon: "◧" },
  { href: "/control-center/orders", label: "Orders", icon: "▤" },
  { href: "/control-center/products", label: "Products", icon: "◈" },
  { href: "/control-center/categories", label: "Categories", icon: "☰" },
  { href: "/control-center/customers", label: "Customers", icon: "☺" },
  { href: "/control-center/analytics", label: "Analytics", icon: "▲" },
  { href: "/control-center/marketing", label: "Marketing", icon: "✦" },
  { href: "/control-center/affiliates", label: "Affiliates", icon: "❖" },
  { href: "/control-center/reviews", label: "Reviews", icon: "★" },
  { href: "/control-center/payments", label: "Payments", icon: "◉" },
  { href: "/control-center/settings", label: "Settings", icon: "⚙" },
];

function SignIn() {
  const { signIn, googleSignIn, resetPassword, user, logOut } = useControl();
  const configured = isFirebaseConfigured();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    if (mode === "reset") setInfo(await resetPassword(email));
    else setError((await signIn(email, password)) ?? "");
    setBusy(false);
  };
  const google = async () => {
    setBusy(true);
    setError((await googleSignIn()) ?? "");
    setBusy(false);
  };

  return (
    <div className="cc-center">
      <form className="cc-card cc-login" onSubmit={submit}>
        <div className="cc-login-logo"><Brand height={44} href={null} /></div>
        <h1>Control Center</h1>
        <p className="cc-muted">{mode === "login" ? "Owner sign-in only." : "Enter the owner email to receive a reset link."}</p>
        {user && !isOwnerEmail(user.email) ? <p className="cc-banner">You are signed in as a customer ({user.email}). <button type="button" className="cc-linkbtn" onClick={() => void logOut()}>Sign out</button> and use the owner account.</p> : null}
        <label className="cc-field">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" /></label>
        {mode === "login" ? (
          <label className="cc-field">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" /></label>
        ) : null}
        {error ? <p className="cc-error" role="alert">{error}</p> : null}
        {info ? <p className="cc-ok" role="status">{info}</p> : null}
        <button className="cc-btn cc-primary" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Send reset link"}</button>
        {mode === "login" ? (
          <>
            <button type="button" className="cc-btn cc-google" onClick={() => void google()} disabled={busy}><span aria-hidden="true">G</span> Sign in with Google</button>
            <button type="button" className="cc-linkbtn" onClick={() => { setMode("reset"); setError(""); }}>Forgot password?</button>
          </>
        ) : (
          <button type="button" className="cc-linkbtn" onClick={() => { setMode("login"); setInfo(""); }}>Back to sign in</button>
        )}
        {!configured ? (
          <p className="cc-muted" style={{ fontSize: 12 }}>
            Firebase is not connected yet, so sign-in cannot work. <a href="/control-center?preview=1" className="cc-link">Open preview without saving</a>
          </p>
        ) : null}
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
        <p>You are signed in as <b>{user?.email}</b>, but this account is not set up as the admin yet.</p>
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
      {open ? <button className="cc-side-backdrop" aria-label="Close menu" onClick={() => setOpen(false)} /> : null}
      <aside className={`cc-side${open ? " open" : ""}`}>
        <div className="cc-brand"><Brand height={34} href={null} sub={null} /><small>Control Center</small></div>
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
          <button className="cc-btn" onClick={() => void c.saveNow()} disabled={c.saveState === "saving"}>Save now</button>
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
  return (
    <Suspense fallback={<div className="cc-center"><p className="cc-muted">Loading…</p></div>}>
      <Frame>{children}</Frame>
    </Suspense>
  );
}

export default function ControlShell({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <ControlProvider>
        <Gate>{children}</Gate>
      </ControlProvider>
    </StoreProvider>
  );
}
