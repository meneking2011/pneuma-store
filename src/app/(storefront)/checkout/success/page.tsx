"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useStore } from "@/components/store/StoreProvider";
import ReviewPrompt from "@/components/store/ReviewPrompt";
import { useCustomer } from "@/components/store/CustomerProvider";

function Inner() {
  const params = useSearchParams();
  const number = params.get("order") ?? "";
  const bank = params.get("bank") === "1";
  const trackingId = params.get("t") ?? "";
  const { clearCart, payments } = useStore();
  const { user } = useCustomer();

  useEffect(() => {
    if (number) clearCart();
    if (number && trackingId) {
      try {
        const list = JSON.parse(localStorage.getItem("pneuma.myorders") || "[]") as { number: string; proof: string }[];
        const rest = Array.isArray(list) ? list.filter((o) => o.number !== number) : [];
        localStorage.setItem("pneuma.myorders", JSON.stringify([{ number, proof: trackingId }, ...rest].slice(0, 20)));
      } catch {
        /* not remembered on this device */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [number]);

  return (
    <main className="inner">
      <div className="empty glass">
        <h3>{bank ? "Order received" : "Thank you for your order"}</h3>
        {number ? <p>Your Order ID is <b>{number}</b>{trackingId ? <> and your Tracking ID is <b>{trackingId}</b></> : null}. We also emailed them to you.</p> : null}
        <p className="co-gift">🎁 <b>Please check your email.</b> {bank ? "Your free gifts (a guide for each product you bought) will be emailed to you as soon as your payment is confirmed." : "We are sending your receipt and your free gifts (a guide for each product you bought). If you do not see it in a few minutes, look in Spam or Promotions."}</p>
        {bank ? (
          <div className="co-bank" style={{ textAlign: "left", maxWidth: 420 }}>
            <b>Send your transfer to</b>
            <dl>
              {payments.bank.bankName ? <div><dt>Bank</dt><dd>{payments.bank.bankName}</dd></div> : null}
              {payments.bank.accountName ? <div><dt>Account name</dt><dd>{payments.bank.accountName}</dd></div> : null}
              {payments.bank.accountNumber ? <div><dt>Account number</dt><dd>{payments.bank.accountNumber}</dd></div> : null}
              {payments.bank.routingOrSort ? <div><dt>Routing / sort code</dt><dd>{payments.bank.routingOrSort}</dd></div> : null}
              {payments.bank.swiftOrIban ? <div><dt>SWIFT / IBAN</dt><dd>{payments.bank.swiftOrIban}</dd></div> : null}
            </dl>
            <p>Use <b>{number}</b> as the payment reference. {payments.bank.instructions}</p>
          </div>
        ) : (
          <p>We are confirming your payment. This can take a moment.</p>
        )}
        {!bank && number && trackingId ? <ReviewPrompt order={number} proof={trackingId} defaultName={user?.displayName ?? ""} /> : null}
        <div className="acct-actions" style={{ justifyContent: "center" }}>
          {user ? <Link href="/account/orders" className="btn-glass btn-strong">Track my order</Link> : <Link href={`/track?order=${encodeURIComponent(number)}&t=${encodeURIComponent(trackingId)}`} className="btn-glass btn-strong">Track my order</Link>}
          <Link href="/shop" className="btn-glass">Keep shopping</Link>
        </div>
      </div>
    </main>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={<main className="inner"><p className="inner-note">Loading…</p></main>}>
      <Inner />
    </Suspense>
  );
}
