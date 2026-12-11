"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { cleanCode, getRef, setRef } from "@/lib/affiliate/ref";
import { addressError, cleanPhoneInput, emailError, firstError, nameError, normalizePhone, phoneError, placeError, postcodeError } from "@/lib/validate";
import { useStore } from "@/components/store/StoreProvider";
import { useCustomer } from "@/components/store/CustomerProvider";
import { auth } from "@/lib/firebase/client";
import { useCurrency, formatBase } from "@/lib/currency/store";
import { STORE } from "@/lib/catalog/settings";
import { deliveryCost } from "@/lib/catalog/delivery";


export default function CheckoutPage() {
  const { lines, products, count, payments } = useStore();
  const { format: formatMoney } = useCurrency();
  const { converted } = useCurrency();
  const customerAccount = useCustomer();
  const methods = [
    ...payments.methods.filter((m) => m.enabled).map((m) => ({ id: m.id as string, label: m.label, hint: m.instructions })),
    ...(payments.bank.enabled ? [{ id: "bank", label: "Bank transfer", hint: "Pay by sending a transfer from your bank." }] : []),
  ];
  const [chosen, setMethod] = useState<string>("");
  const method = methods.some((m) => m.id === chosen) ? chosen : (methods[0]?.id ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [refInput, setRefInput] = useState("");
  const [refInfo, setRefInfo] = useState<{ valid: boolean; discount?: number; name?: string } | null>(null);
  const [refBusy, setRefBusy] = useState(false);
  const [refLocked, setRefLocked] = useState(false);
  const [phone, setPhone] = useState("");

  const verifyRef = useCallback(async (code: string) => {
    const c = cleanCode(code);
    if (!c) {
      setRefInfo(null);
      setRef("");
      return;
    }
    setRefBusy(true);
    try {
      const j = (await (await fetch(`/api/affiliate/verify?code=${c}`)).json()) as { valid: boolean; discount?: number; name?: string };
      setRefInfo(j);
      if (j.valid) {
        setRef(c);
        setRefLocked(true); // once a valid code is in, it stays: it cannot be changed or removed
      } else if (refLocked) {
        setRefLocked(false);
      }
    } catch {
      setRefInfo({ valid: false });
    }
    setRefBusy(false);
  }, [refLocked]);
  useEffect(() => {
    const saved = getRef();
    if (saved) {
      queueMicrotask(() => setRefInput(saved));
      queueMicrotask(() => void verifyRef(saved));
    }
  }, [verifyRef]);

  const rows = lines.flatMap((line) => {
    const product = products.find((p) => p.id === line.productId);
    return product ? [{ line, product }] : [];
  });
  const subtotal = rows.reduce((s, r) => s + r.product.price * r.line.qty, 0);
  const discountAmt = refInfo?.valid ? Math.round(subtotal * (refInfo.discount ?? 0)) / 100 : 0;
  const delivery = deliveryCost(STORE.freeDelivery, STORE.deliveryFee, rows.map((r) => ({ productId: r.product.id, qty: r.line.qty, price: r.product.price })));

  if (count > 0 && customerAccount.ready && !customerAccount.user && !customerAccount.guest) {
    return (
      <main className="inner">
        <div className="empty glass">
          <h3>Sign in or continue as a guest</h3>
          <p>Create an account to track your order, or check out as a guest.</p>
          <button className="btn-glass btn-strong" onClick={() => customerAccount.openAuth("/checkout")}>Continue</button>
        </div>
      </main>
    );
  }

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
      ["name", "email", "phone", "address", "city", "region", "postcode", "country"].map((k) => [k, String(form.get(k) ?? "").trim()]),
    ) as Record<string, string>;
    const problem = firstError(
      nameError(customer.name),
      emailError(customer.email),
      phoneError(customer.phone),
      addressError(customer.address),
      placeError(customer.city, "city"),
      placeError(customer.region, "state / region", false),
      postcodeError(customer.postcode),
      placeError(customer.country, "country"),
    );
    if (problem) {
      setMessage(problem);
      return;
    }
    customer.phone = normalizePhone(customer.phone);
    setBusy(true);
    setMessage("");
    try {
      // Only ids, options and quantities leave the browser. The server must price the order itself.
      const idToken = auth?.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          method,
          customer,
          idToken,
          refCode: refInfo?.valid ? cleanCode(refInput) : undefined,
          items: rows.map((r) => ({ productId: r.line.productId, variant: r.line.variant, qty: r.line.qty })),
        }),
      });
      const data: { url?: string; error?: string } = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error || "Payment is unavailable right now. Please try again, or contact us for assistance.");
      window.location.assign(data.url);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Payment is unavailable right now. Please try again, or contact us for assistance.");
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
            <label>Full name<input name="name" required autoComplete="name" maxLength={80} defaultValue={customerAccount.name} /></label>
            <label>Email<input name="email" type="email" required autoComplete="email" maxLength={160} defaultValue={customerAccount.user?.email ?? ""} /></label>
            <label>Phone (with country code)<input name="phone" type="tel" inputMode="tel" required autoComplete="tel" placeholder="+234 803 123 4567" value={phone} onChange={(e) => setPhone(cleanPhoneInput(e.target.value))} /></label>
          </fieldset>

          <fieldset className="glass co-box">
            <legend>Delivery address</legend>
            <label>Address<input name="address" required autoComplete="street-address" maxLength={240} /></label>
            <div className="co-row">
              <label>City<input name="city" required autoComplete="address-level2" maxLength={100} /></label>
              <label>State / region<input name="region" autoComplete="address-level1" /></label>
            </div>
            <div className="co-row">
              <label>Postcode<input name="postcode" autoComplete="postal-code" maxLength={12} /></label>
              <label>Country<input name="country" required autoComplete="country-name" /></label>
            </div>
          </fieldset>

          <fieldset className="glass co-box">
            <legend>Referral code</legend>
            <div className="co-ref">
              <span>{refLocked ? "Your referral code from your invite link is applied and cannot be changed." : customerAccount.user ? "Have a referral code from a friend?" : "Shopping as a guest? If a friend invited you, enter their referral code to get a discount."}</span>
              <div className="co-ref-row">
                <input value={refInput} readOnly={refLocked} onChange={(e) => { setRefInput(e.target.value); setRefInfo(null); }} placeholder="e.g. AMARA10" autoComplete="off" />
                {refLocked ? <span className="co-ref-lock" aria-label="Locked">🔒</span> : <button type="button" className="btn-glass" disabled={refBusy || !refInput.trim()} onClick={() => verifyRef(refInput)}>{refBusy ? "Checking…" : "Apply"}</button>}
              </div>
              {refInfo?.valid ? <span>✓ Code accepted: {refInfo.discount}% off{refInfo.name ? ` (from ${refInfo.name})` : ""}.</span> : null}
              {refInfo && !refInfo.valid ? <span className="aff-error">That code is not valid. Check it, or clear the box.</span> : null}
            </div>
          </fieldset>

          <fieldset className="glass co-box">
            <legend>Payment</legend>
            <div className="pay-methods" role="radiogroup" aria-label="Payment method">
              {methods.map((m) => (
                <label key={m.id} className="pay-method" data-on={method === m.id}>
                  <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} />
                  <span>
                    <strong>{m.label}</strong>
                    <small>{m.hint}</small>
                  </span>
                </label>
              ))}
            </div>
            {method === "card" || method === "stripe" || method === "paystack" ? (
              <p className="co-secure">
                <b>Card details are entered on your payment provider\u2019s secure page</b> after you press the button. We never see or store your card number.
              </p>
            ) : null}
            {method === "bank" ? (
              <div className="co-bank">
                <b>Send your transfer to</b>
                <dl>
                  {payments.bank.bankName ? <div><dt>Bank</dt><dd>{payments.bank.bankName}</dd></div> : null}
                  {payments.bank.accountName ? <div><dt>Account name</dt><dd>{payments.bank.accountName}</dd></div> : null}
                  {payments.bank.accountNumber ? <div><dt>Account number</dt><dd>{payments.bank.accountNumber}</dd></div> : null}
                  {payments.bank.routingOrSort ? <div><dt>Routing / sort code</dt><dd>{payments.bank.routingOrSort}</dd></div> : null}
                  {payments.bank.swiftOrIban ? <div><dt>SWIFT / IBAN</dt><dd>{payments.bank.swiftOrIban}</dd></div> : null}
                </dl>
                <p>{payments.bank.instructions}</p>
              </div>
            ) : null}
            {methods.length === 0 ? <p className="inner-note">No payment methods are switched on yet.</p> : null}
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
          {discountAmt > 0 ? <div className="co-line"><span>Referral discount ({refInfo?.discount}%)</span><b>-{formatMoney(discountAmt)}</b></div> : null}
          <div className="co-line"><span>Delivery</span><b>{delivery === 0 ? "Free" : formatMoney(delivery)}</b></div>
          <div className="co-line co-total"><span>Total</span><b>{formatMoney(subtotal - discountAmt + delivery)}</b></div>
          {converted ? <p className="co-note">Prices are shown in your chosen currency for reference. You are charged {formatBase(subtotal - discountAmt + delivery)} (the store currency, {STORE.currency}); your bank converts it.</p> : null}
          <button type="submit" className="btn-glass btn-strong btn-wide" disabled={busy}>
            {busy ? "Starting payment…" : `Pay ${formatMoney(subtotal - discountAmt + delivery)}`}
          </button>
          {message ? <p className="co-msg" role="alert">{message}</p> : null}
        </aside>
      </form>
    </main>
  );
}
