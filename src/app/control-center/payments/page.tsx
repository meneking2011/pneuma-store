"use client";

import { useState } from "react";
import { useControl } from "@/lib/control/ControlProvider";
import type { BankTransfer, PaymentMethodCfg } from "@/lib/catalog/live";

const SECRET_LABEL: Record<PaymentMethodCfg["id"], string> = {
  card: "Card processor secret key",
  stripe: "Stripe secret key",
  paystack: "Paystack secret key",
  paypal: "PayPal client secret",
};

export default function PaymentsPage() {
  const { draft, edit, privates, editPrivates } = useControl();
  const [network, setNetwork] = useState("");
  if (!draft) return null;
  const pay = draft.payments;

  const setMethod = (id: PaymentMethodCfg["id"], patch: Partial<PaymentMethodCfg>) =>
    edit((d) => ({ ...d, payments: { ...d.payments, methods: d.payments.methods.map((m) => (m.id === id ? { ...m, ...patch } : m)) } }));
  const setBank = (patch: Partial<BankTransfer>) => edit((d) => ({ ...d, payments: { ...d.payments, bank: { ...d.payments.bank, ...patch } } }));

  return (
    <>
      <div className="cc-head"><h1>Payments</h1></div>
      <p className="cc-muted">Choose which payment options customers see at checkout and add your details for each. Taking real card payments also needs the payment server, which is the next build step.</p>

      <div className="cc-grid2">
        {pay.methods.map((m) => (
          <div className="cc-card" key={m.id}>
            <label className="cc-check"><input type="checkbox" checked={m.enabled} onChange={(e) => setMethod(m.id, { enabled: e.target.checked })} /> <b>{m.label}</b></label>
            <label className="cc-field">Name shown to customers<input value={m.label} onChange={(e) => setMethod(m.id, { label: e.target.value })} /></label>
            <label className="cc-field">Short instructions<textarea value={m.instructions} onChange={(e) => setMethod(m.id, { instructions: e.target.value })} /></label>
            <label className="cc-field">Public key / client ID<input value={m.publicKey} onChange={(e) => setMethod(m.id, { publicKey: e.target.value })} placeholder="pk_… (safe to publish)" /></label>
            <label className="cc-field">{SECRET_LABEL[m.id]} <span className="cc-pill">private</span>
              <input type="password" autoComplete="off" value={privates.secrets[m.id] ?? ""} onChange={(e) => editPrivates((p) => ({ ...p, secrets: { ...p.secrets, [m.id]: e.target.value } }))} placeholder="sk_…" />
              <small>Saved admin-only. Never published to the website.</small>
            </label>
          </div>
        ))}

        <div className="cc-card">
          <label className="cc-check"><input type="checkbox" checked={pay.bank.enabled} onChange={(e) => setBank({ enabled: e.target.checked })} /> <b>Manual bank transfer</b></label>
          <p className="cc-muted">Customers see these details at checkout and send the money themselves. You confirm the payment in Orders.</p>
          <label className="cc-field">Bank name<input value={pay.bank.bankName} onChange={(e) => setBank({ bankName: e.target.value })} /></label>
          <label className="cc-field">Account name<input value={pay.bank.accountName} onChange={(e) => setBank({ accountName: e.target.value })} /></label>
          <label className="cc-field">Account number<input value={pay.bank.accountNumber} onChange={(e) => setBank({ accountNumber: e.target.value })} /></label>
          <div className="cc-row">
            <label className="cc-field">Routing / sort code<input value={pay.bank.routingOrSort} onChange={(e) => setBank({ routingOrSort: e.target.value })} /></label>
            <label className="cc-field">SWIFT / IBAN<input value={pay.bank.swiftOrIban} onChange={(e) => setBank({ swiftOrIban: e.target.value })} /></label>
          </div>
          <label className="cc-field">Instructions<textarea value={pay.bank.instructions} onChange={(e) => setBank({ instructions: e.target.value })} /></label>
        </div>

        <div className="cc-card">
          <h2>Card networks</h2>
          <p className="cc-muted">Shown when a customer pays by credit or debit card.</p>
          <div className="cc-actions">
            {pay.cardNetworks.map((n) => (
              <span className="cc-pill" key={n}>{n} <button style={{ all: "unset", cursor: "pointer", marginLeft: 6 }} aria-label={`Remove ${n}`} onClick={() => edit((d) => ({ ...d, payments: { ...d.payments, cardNetworks: d.payments.cardNetworks.filter((x) => x !== n) } }))}>×</button></span>
            ))}
          </div>
          <div className="cc-actions">
            <input className="cc-input" style={{ maxWidth: 220 }} value={network} onChange={(e) => setNetwork(e.target.value)} placeholder="e.g. Discover" />
            <button className="cc-btn" onClick={() => { const n = network.trim(); if (n && !pay.cardNetworks.includes(n)) edit((d) => ({ ...d, payments: { ...d.payments, cardNetworks: [...d.payments.cardNetworks, n] } })); setNetwork(""); }}>Add</button>
          </div>
        </div>
      </div>
    </>
  );
}
