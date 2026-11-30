"use client";

import { useState } from "react";
import { useCustomer } from "@/components/store/CustomerProvider";

export default function ProfilePage() {
  const c = useCustomer();
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  if (!c.ready) return <p className="inner-note">Loading…</p>;
  if (!c.user) {
    return (
      <div className="empty glass">
        <h3>{c.guest ? "You are browsing as a guest" : "Sign in to see your profile"}</h3>
        <p>Create an account to keep your orders, tracking and bookmarks together.</p>
        <button className="btn-glass btn-strong" onClick={() => c.openAuth("/account")}>Sign in or create account</button>
      </div>
    );
  }

  const shown = name || c.name;
  const initial = (c.name || c.user.email || "?").trim().charAt(0).toUpperCase();
  return (
    <section className="acct-card glass">
      <div className="acct-avatar">
        {c.user.photoURL ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={c.user.photoURL} alt="" referrerPolicy="no-referrer" />
        ) : (
          <span>{initial}</span>
        )}
      </div>
      <div className="acct-fields">
        <label>Name
          <input value={shown} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>Email
          <input value={c.user.email ?? ""} readOnly />
        </label>
        <div className="acct-actions">
          <button className="btn-glass btn-strong" onClick={async () => setMsg((await c.updateName(shown)) ?? "Saved.")}>Save name</button>
          <button className="btn-glass" onClick={() => void c.logOut()}>Sign out</button>
        </div>
        {msg ? <p className="inner-note" role="status">{msg}</p> : null}
      </div>
    </section>
  );
}
