"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useCustomer } from "@/components/store/CustomerProvider";
import { useMyAffiliate } from "@/lib/affiliate/useMyAffiliate";
import { auth } from "@/lib/firebase/client";
import { cleanPhoneInput, firstError, nameError, phoneError } from "@/lib/validate";

export default function AffiliateSignup() {
  const c = useCustomer();
  const router = useRouter();
  const { aff, loading } = useMyAffiliate();
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const bad = firstError(nameError(name || c.name || ""), phoneError(whatsapp, "WhatsApp number"));
    if (bad) {
      setError(bad);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const idToken = await auth?.currentUser?.getIdToken();
      const res = await fetch("/api/affiliate/signup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken, name: name || c.name, whatsapp }) });
      const j = (await res.json().catch(() => ({}))) as { code?: string; error?: string };
      if (!res.ok || !j.code) throw new Error(j.error || "Sign-up is unavailable right now. Please try again later, or contact us for assistance.");
      router.push("/affiliate/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setBusy(false);
    }
  };

  return (
    <main className="inner">
      <div className="aff-card glass">
        <p className="aff-kicker">Affiliate programme</p>
        <h1>Earn when your friends shop</h1>
        <ul className="aff-list">
          <li>No cost to join. You get your own code and link.</li>
          <li>Your friends get a discount. You earn a commission on every paid order.</li>
          <li>Top affiliates on the leaderboard earn even more. <Link href="/affiliate/leaderboard">See the leaderboard</Link></li>
          <li>Paid weekly to your bank, OPay or PalmPay.</li>
        </ul>
        {loading ? (
          <p>One moment…</p>
        ) : aff ? (
          <Link className="btn-glass btn-strong" href="/affiliate/dashboard">Open my dashboard ({aff.code})</Link>
        ) : !c.user ? (
          <>
            <p>Create a free account or sign in first. It takes a minute.</p>
            <button className="btn-glass btn-strong" onClick={() => c.openAuth("/affiliate")}>Sign in or create account</button>
          </>
        ) : (
          <form className="aff-form" onSubmit={submit}>
            <label>Full name<input value={name || c.name || ""} onChange={(e) => setName(e.target.value)} required autoComplete="name" /></label>
            <label>WhatsApp number (with country code)<input value={whatsapp} onChange={(e) => setWhatsapp(cleanPhoneInput(e.target.value))} required inputMode="tel" type="tel" placeholder="+234 803 123 4567" autoComplete="tel" /></label>
            <label>Email<input value={c.user.email ?? ""} readOnly /></label>
            {error ? <p className="aff-error" role="alert">{error}</p> : null}
            <button className="btn-glass btn-strong" disabled={busy}>{busy ? "Creating…" : "Get my code"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
