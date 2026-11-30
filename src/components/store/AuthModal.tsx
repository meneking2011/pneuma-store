"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useCustomer } from "./CustomerProvider";
import Brand from "./Brand";

/** Shown when a shopper presses Checkout (or Sign in). Sign in, create an account, Google, or continue as guest. */
export default function AuthModal() {
  const c = useCustomer();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!c.authOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && c.closeAuth();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [c.authOpen, c]);

  useEffect(() => {
    if (!c.authOpen) {
      setError("");
      setInfo("");
      setPassword("");
    }
  }, [c.authOpen]);

  if (!c.authOpen) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setInfo("");
    if (mode === "reset") setInfo(await c.reset(email));
    else if (mode === "up") setError((await c.signUp(name, email, password)) ?? "");
    else setError((await c.signIn(email, password)) ?? "");
    setBusy(false);
  };
  const google = async () => {
    setBusy(true);
    setError((await c.google()) ?? "");
    setBusy(false);
  };

  return (
    <div className="auth-root" role="dialog" aria-modal="true" aria-label="Sign in">
      <div className="auth-backdrop" onClick={c.closeAuth} />
      <form className="auth glass" onSubmit={submit}>
        <button type="button" className="icon-btn auth-close" onClick={c.closeAuth} aria-label="Close">✕</button>
        <div className="auth-logo"><Brand height={40} href={null} /></div>
        <h2>{mode === "up" ? "Create your account" : mode === "reset" ? "Reset your password" : "Sign in to continue"}</h2>

        {mode === "up" ? <label>Full name<input value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label> : null}
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
        {mode !== "reset" ? (
          <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={mode === "up" ? "new-password" : "current-password"} /></label>
        ) : null}

        {error ? <p className="auth-error" role="alert">{error}</p> : null}
        {info ? <p className="auth-info" role="status">{info}</p> : null}

        <button className="btn-glass btn-strong btn-wide" disabled={busy}>
          {busy ? "Please wait…" : mode === "up" ? "Create account" : mode === "reset" ? "Send reset link" : "Sign in"}
        </button>

        {mode !== "reset" ? (
          <button type="button" className="btn-glass btn-wide auth-google" onClick={() => void google()} disabled={busy}>
            <span aria-hidden="true">G</span> Continue with Google
          </button>
        ) : null}

        <div className="auth-links">
          {mode === "in" ? (
            <>
              <button type="button" onClick={() => { setMode("up"); setError(""); }}>Create an account</button>
              <button type="button" onClick={() => { setMode("reset"); setError(""); }}>Forgot password?</button>
            </>
          ) : (
            <button type="button" onClick={() => { setMode("in"); setError(""); setInfo(""); }}>Back to sign in</button>
          )}
        </div>

        <div className="auth-or"><span>or</span></div>
        <button type="button" className="btn-glass btn-wide" onClick={c.continueAsGuest}>Continue as guest</button>
      </form>
    </div>
  );
}
