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
  const origin = typeof window !== "undefined" ? window.location.origin : "https://YOUR-SITE";
  if (!draft) return null;
  const pay = draft.payments;

  const setMethod = (id: PaymentMethodCfg["id"], patch: Partial<PaymentMethodCfg>) =>
    edit((d) => ({ ...d, payments: { ...d.payments, methods: d.payments.methods.map((m) => (m.id === id ? { ...m, ...patch } : m)) } }));
  const setBank = (patch: Partial<BankTransfer>) => edit((d) => ({ ...d, payments: { ...d.payments, bank: { ...d.payments.bank, ...patch } } }));

  return (
    <>
      <div className="cc-head"><h1>Payments</h1></div>
      <p className="cc-muted">Choose which payment options customers see at checkout and add your details for each. Taking real card payments also needs the payment server, which is the next build step.</p>

      <div className="cc-card">
        <h2>What makes Stripe and Paystack actually work</h2>
        <p className="cc-muted">Customers pay on Stripe's or Paystack's own secure page (the site never sees card numbers). For that, the server needs these, all of which you enter or set once:</p>
        <ol className="cc-steps">
          <li><b>Stripe secret key</b> (<code>sk_live_…</code>, or <code>sk_test_…</code> to practise) in the Stripe card below. The public key alone is not enough.</li>
          <li><b>Stripe webhook:</b> in Stripe → Developers → Webhooks → Add endpoint → URL <code className="cc-copy">{origin}/api/webhooks/stripe</code> → events <code>checkout.session.completed</code> and <code>checkout.session.async_payment_succeeded</code>. Paste its signing secret (<code>whsec_…</code>) in the field below.</li>
          <li><b>Paystack:</b> secret key below, and in Paystack → Settings → API Keys &amp; Webhooks set the webhook URL to <code className="cc-copy">{origin}/api/webhooks/paystack</code>.</li>
          <li><b>One Vercel setting:</b> <code>FIREBASE_SERVICE_ACCOUNT</code> (the Firebase service-account JSON). It lets the server check prices and save orders. Without it, checkout says it is not connected.</li>
          <li>Press <b>Save now</b> here, then <b>Publish</b> so the checkout shows the methods you switched on.</li>
        </ol>
        <p className="cc-muted">If you prefer, the secret keys can live only in Vercel as <code>STRIPE_SECRET_KEY</code>, <code>STRIPE_WEBHOOK_SECRET</code> and <code>PAYSTACK_SECRET_KEY</code>. Those win over what is saved here. PayPal is not connected yet.</p>
      </div>

      <div className="cc-grid2">
        {pay.methods.map((m) => (
          <div className="cc-card" key={m.id}>
            <label className="cc-check"><input type="checkbox" checked={m.enabled} onChange={(e) => setMethod(m.id, { enabled: e.target.checked })} /> <b>{m.label}</b></label>
            <label className="cc-field">Name shown to customers<input value={m.label} onChange={(e) => setMethod(m.id, { label: e.target.value })} /></label>
            <label className="cc-field">Short instructions<textarea value={m.instructions} onChange={(e) => setMethod(m.id, { instructions: e.target.value })} /></label>
            <label className="cc-field">Public key / client ID<input value={m.publicKey} onChange={(e) => setMethod(m.id, { publicKey: e.target.value })} placeholder="pk_… (safe to publish)" /></label>
            <label className="cc-field">{SECRET_LABEL[m.id]} <span className="cc-pill">private</span>
              <input type="password" autoComplete="off" value={privates.secrets[m.id] ?? ""} onChange={(e) => editPrivates((p) => ({ ...p, secrets: { ...p.secrets, [m.id]: e.target.value } }))} placeholder={m.id === "paystack" ? "sk_live_… or sk_test_…" : "sk_live_… or sk_test_…"} />
              <small>Saved admin-only. Never published to the website.</small>
            </label>
            {m.id === "stripe" ? (
              <label className="cc-field">Stripe webhook signing secret <span className="cc-pill">private</span>
                <input type="password" autoComplete="off" value={privates.secrets.stripe_webhook ?? ""} onChange={(e) => editPrivates((p) => ({ ...p, secrets: { ...p.secrets, stripe_webhook: e.target.value } }))} placeholder="whsec_…" />
                <small>Lets Stripe tell the site an order was paid.</small>
              </label>
            ) : null}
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
          <h2>Card payments &amp; Paystack currency</h2>
          <p className="cc-muted">
            Customers never type card numbers on your site. They press Pay and enter the card on the provider&apos;s secure page. Choose which provider handles the &quot;Credit / debit card&quot; option.
          </p>
          <label className="cc-field">
            Card payments go through
            <select value={pay.cardProcessor ?? "auto"} onChange={(e) => edit((d) => ({ ...d, payments: { ...d.payments, cardProcessor: e.target.value as "auto" | "stripe" | "paystack" } }))}>
              <option value="auto">Automatic (Stripe if its key is saved, otherwise Paystack)</option>
              <option value="paystack">Paystack</option>
              <option value="stripe">Stripe</option>
            </select>
          </label>
          <label className="cc-field">
            Paystack charges in
            <select value={pay.paystackCurrency ?? "NGN"} onChange={(e) => edit((d) => ({ ...d, payments: { ...d.payments, paystackCurrency: e.target.value } }))}>
              {["NGN", "GHS", "ZAR", "KES", "USD"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <p className="cc-muted">Your prices stay in USD. At payment time they are converted to this currency. If Paystack says &quot;currency not supported&quot;, pick the currency your Paystack account was created for (Nigeria = NGN).</p>
        </div>
      </div>
    </>
  );
}
