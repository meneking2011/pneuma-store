"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { deliveryFor, formatMoney } from "@/lib/catalog/helpers";

type Method = "card" | "stripe" | "paystack" | "paypal";
const METHODS: { id: Method; label: string; hint: string }[] = [
  { id: "card", label: "Credit / debit card", hint: "Pick your card network, then enter the card on the secure form." },
  { id: "stripe", label: "Stripe", hint: "Pay with Stripe, including wallets such as Apple Pay and Google Pay." },
  { id: "paystack", label: "Paystack", hint: "Pay with Paystack: card, bank or transfer." },
  { id: "paypal", label: "PayPal", hint: "Pay from your PayPal balance or linked account." },
];
const NETWORKS = ["Visa", "Mastercard", "Verve", "American Express", "Other"];

// Optional: your server endpoint that creates the payment session and returns { url }.
const ENDPOINT = process.env.NEXT_PUBLIC_CHECKOUT_ENDPOINT || "";

export default function CheckoutPage() {
  const { lines, products, count } = useStore();
  const [method, setMethod] = useState<Method>("card");
  const [network, setNetwork] = useState("Visa");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const rows = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.productId);
    return product ? [{ line, product }] : [];
  });
  const subtotal = rows.reduce((s, r) => s + r.product.price * r.line.qty, 0);
  const delivery = deliveryFor(subtotal);

  if (count === 0) {
    return (
      <main className="inner">
        <div className="empty glass">
          <h3>Your bag is empty</h3>
          <p>Add something you love, then come back to check out.</p>
          <Link href="/shop" className="btn-glass btn-strong">Browse the shop</Link>
        </div>
      </main>
    );
  }

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const customer = Object.fromEntries(
      ["name", "email", "phone", "address", "city", "region", "postcode", "country"].map((k) => [k, String(form.get(k) ?? "")]),
    );
    if (!ENDPOINT) {
      setMessage("Payments are not connected yet. Add your payment provider keys on the server and set NEXT_PUBLIC_CHECKOUT_ENDPOINT.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      // Only ids, options and quantities leave the browser. The server must price the order itself.
      const res = await fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          network: method === "card" ? network : undefined,
          customer,
          items: rows.map((r) => ({ productId: r.line.productId, variant: r.line.variant, qty: r.line.qty })),
        }),
      });
      const data: { url?: string; error?: string } = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Could not start payment");
      window.location.assign(data.url);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Could not start payment");
      setBusy(false);
    }
  };

  return (
    <main className="inner">
      <header className="inner-head">
        <p className="eyebrow">Checkout</p>
        <h1>Almost <span>there</span></h1>
      </header>

      <form className="co" onSubmit={submit}>
        <div className="co-main">
          <fieldset className="glass co-box">
            <legend>Contact</legend>
            <label>Full name<input name="name" required autoComplete="name" /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" /></label>
            <label>Phone<input name="phone" type="tel" autoComplete="tel" /></label>
          </fieldset>

          <fieldset className="glass co-box">
            <legend>Delivery address</legend>
            <label>Address<input name="address" required autoComplete="street-address" /></label>
            <div className="co-row">
              <label>City<input name="city" required autoComplete="address-level2" /></label>
              <label>State / region<input name="region" autoComplete="address-level1" /></label>
            </div>
            <div className="co-row">
              <label>Postcode<input name="postcode" autoComplete="postal-code" /></label>
              <label>Country<input name="country" required autoComplete="country-name" /></label>
            </div>
          </fieldset>

          <fieldset className="glass co-box">
            <legend>Payment</legend>
            <div className="pay-methods" role="radiogroup" aria-label="Payment method">
              {METHODS.map((m) => (
                <label key={m.id} className="pay-method" data-on={method === m.id}>
                  <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span>
                    <strong>{m.label}</strong>
                    <small>{m.hint}</small>
                  </span>
                </label>
              ))}
            </div>
            {method === "card" ? (
              <div className="pay-networks" role="radiogroup" aria-label="Card network">
                {NETWORKS.map((n) => (
                  <button type="button" key={n} role="radio" aria-checked={network === n} data-on={network === n} onClick={() => setNetwork(n)}>
                    {n}
                  </button>
                ))}
              </div>
            ) : null}
            <p className="inner-note">
              Card and account details are entered on your payment provider&apos;s secure page, never on this site.
            </p>
          </fieldset>
        </div>

        <aside className="co-summary glass">
          <h2>Order summary</h2>
          {rows.map(({ line, product }) => (
            <div className="co-line" key={line.productId + line.variant}>
              <span>{product.title}{line.variant ? ` · ${line.variant}` : ""} × {line.qty}</span>
              <b>{formatMoney(product.price * line.qty)}</b>
            </div>
          ))}
          <div className="co-line"><span>Subtotal</span><b>{formatMoney(subtotal)}</b></div>
          <div className="co-line"><span>Delivery</span><b>{delivery === 0 ? "Free" : formatMoney(delivery)}</b></div>
          <div className="co-line co-total"><span>Total</span><b>{formatMoney(subtotal + delivery)}</b></div>
          <button type="submit" className="btn-glass btn-strong btn-wide" disabled={busy}>
            {busy ? "Starting payment…" : `Pay ${formatMoney(subtotal + delivery)}`}
          </button>
          {message ? <p className="co-msg" role="alert">{message}</p> : null}
        </aside>
      </form>
    </main>
  );
}
