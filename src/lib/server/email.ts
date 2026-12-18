/*
 * Order emails. Uses Resend or Brevo (free tiers, plain REST, no npm package). See sendEmail below.
 * Resend needs two Vercel environment variables:
 *   RESEND_API_KEY   from resend.com (secret, never in code)
 *   EMAIL_FROM       e.g.  Pneuma <orders@yourdomain.com>   (the domain must be verified in Resend)
 * If RESEND_API_KEY is missing, nothing is sent and the order still works.
 */
import { guidesForItems, type Guide } from "./guides";

type OrderLike = Record<string, unknown>;
type Item = { title?: string; variant?: string; qty?: number; price?: number };

const esc = (v: unknown) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

function money(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

export type EmailKind = "received" | "paid" | "shipped";

export function renderOrderEmail(order: OrderLike, kind: EmailKind, storeName: string, origin: string, bank?: Record<string, unknown>, guides: Guide[] = []) {
  const number = String(order.number ?? "");
  const trackingId = String(order.trackingId ?? "");
  const currency = String(order.currency ?? "USD");
  const items = (Array.isArray(order.items) ? order.items : []) as Item[];
  const customer = (order.customer ?? {}) as Record<string, string>;
  const trackUrl = `${origin}/track?order=${encodeURIComponent(number)}&t=${encodeURIComponent(trackingId)}`;

  const heading =
    kind === "paid" ? "Payment received. Thank you!" : kind === "shipped" ? "Your order is on its way" : "We have your order";
  const lead =
    kind === "paid"
      ? `Thanks for shopping with ${storeName}. Your payment is confirmed and we are preparing your order.`
      : kind === "shipped"
        ? `Good news from ${storeName}: your order has shipped.`
        : `Thanks for ordering from ${storeName}. We will confirm as soon as your payment arrives.`;

  const rows = items
    .map(
      (i) =>
        `<tr><td style="padding:8px 0;color:#e8eefc">${esc(i.title)}${i.variant ? ` <span style="color:#8fa3c7">(${esc(i.variant)})</span>` : ""} × ${esc(i.qty)}</td><td style="padding:8px 0;text-align:right;color:#e8eefc">${money(Number(i.price ?? 0) * Number(i.qty ?? 1), currency)}</td></tr>`,
    )
    .join("");

  const bankBlock =
    kind === "received" && bank && bank.enabled
      ? `<div style="margin:18px 0;padding:14px;border:1px solid #223158;border-radius:10px;color:#cfe0ff;font-size:14px"><b>Send your transfer to</b><br>${[
          bank.bankName && `Bank: ${esc(bank.bankName)}`,
          bank.accountName && `Account name: ${esc(bank.accountName)}`,
          bank.accountNumber && `Account number: ${esc(bank.accountNumber)}`,
          bank.routingOrSort && `Routing / sort code: ${esc(bank.routingOrSort)}`,
          bank.swiftOrIban && `SWIFT / IBAN: ${esc(bank.swiftOrIban)}`,
        ]
          .filter(Boolean)
          .join("<br>")}<br>Reference: <b>${esc(number)}</b></div>`
      : "";

  const giftsBlock =
    kind === "paid" && guides.length > 0
      ? `<div style="margin:18px 0;padding:14px 16px;border:1px solid #1f6f86;border-radius:10px;background:#0b2230;color:#cfe9f5;font-size:14px;line-height:1.6"><b style="color:#7be3f7">🎁 Your free gift${guides.length > 1 ? "s" : ""}</b><br>Your product guide${guides.length > 1 ? "s are" : " is"} attached to this email. You can also open ${guides.length > 1 ? "them" : "it"} here:<br>${guides.map((g) => `<a href="${origin}/guides/${encodeURIComponent(g.file)}" style="color:#7be3f7">${esc(g.label)}</a>`).join("<br>")}</div>`
      : kind === "received"
        ? `<div style="margin:18px 0;padding:12px 14px;border:1px solid #223158;border-radius:10px;color:#cfe0ff;font-size:14px">🎁 Your free product guide${items.length > 1 ? "s" : ""} will be emailed to you as soon as your payment is confirmed.</div>`
        : "";

  const ship = [customer.name, customer.address, customer.city, customer.region, customer.postcode, customer.country].filter(Boolean).map(esc).join(", ");

  const html = `<!doctype html><html><body style="margin:0;background:#050a1f;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#050a1f"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#0a1230;border:1px solid #1b2a52;border-radius:16px">
<tr><td align="center" style="padding:0;border-radius:16px 16px 0 0;background:#050a1f"><img src="${origin}/brand/email-logo.png" width="260" alt="${esc(storeName)}" style="display:block;max-width:100%;height:auto;border:0"></td></tr>
<tr><td style="padding:24px 28px;color:#e8eefc">
<h1 style="margin:0 0 8px;font-size:22px;color:#ffffff">${esc(heading)}</h1>
<p style="margin:0 0 18px;color:#b9c7e6;font-size:15px;line-height:1.5">${esc(lead)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:#0e1a42;border-radius:10px"><tr><td style="padding:14px 16px;color:#e8eefc;font-size:14px;line-height:1.7">
<span style="color:#8fa3c7">Bought from</span> <b>${esc(storeName)}</b><br>
<span style="color:#8fa3c7">Order ID</span> <b style="letter-spacing:.5px">${esc(number)}</b><br>
<span style="color:#8fa3c7">Tracking ID</span> <b style="letter-spacing:.5px">${esc(trackingId)}</b>
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px;border-top:1px solid #1b2a52">${rows}
<tr><td style="padding:8px 0;color:#8fa3c7;border-top:1px solid #1b2a52">Delivery</td><td style="padding:8px 0;text-align:right;color:#e8eefc;border-top:1px solid #1b2a52">${Number(order.delivery ?? 0) === 0 ? "Free" : money(Number(order.delivery), currency)}</td></tr>
<tr><td style="padding:8px 0;color:#ffffff"><b>Total</b></td><td style="padding:8px 0;text-align:right;color:#ffffff"><b>${money(Number(order.amount ?? 0), currency)}</b></td></tr></table>
${bankBlock}
${giftsBlock}
${ship ? `<p style="margin:14px 0 0;color:#8fa3c7;font-size:13px">Shipping to: <span style="color:#cfe0ff">${ship}</span></p>` : ""}
<p style="margin:22px 0 8px;text-align:center"><a href="${trackUrl}" style="display:inline-block;padding:12px 22px;background:#22d3ee;color:#041326;text-decoration:none;font-weight:bold;border-radius:999px;font-size:14px">Track your order</a></p>
<p style="margin:12px 0 0;color:#8fa3c7;font-size:12px;line-height:1.5;text-align:center">Use your Order ID and Tracking ID on our Track page any time, whether you checked out as a guest or with an account.</p>
</td></tr></table>
<p style="color:#5f7399;font-size:12px;margin:14px 0 0">${esc(storeName)}</p>
</td></tr></table></body></html>`;

  const text = `${heading}\n\n${lead}\n\nBought from: ${storeName}\nOrder ID: ${number}\nTracking ID: ${trackingId}\nTotal: ${money(Number(order.amount ?? 0), currency)}\n\nTrack your order: ${trackUrl}`;
  return { subject: `${storeName} · ${heading} · ${number}`, html, text };
}

/**
 * Sends one email. Never throws: a mail problem must not break an order.
 * Option A (needs your own domain): Resend. RESEND_API_KEY + EMAIL_FROM.
 * Option B (no domain needed): Brevo, free 300 emails a day. BREVO_API_KEY + BREVO_SENDER_EMAIL (a sender you verified in Brevo)
 *   + optional BREVO_SENDER_NAME. Resend is used first when it is set up, otherwise Brevo.
 */
export type Attachment = { name: string; url: string };

export async function sendEmail(to: string, subject: string, html: string, text: string, attachments: Attachment[] = []): Promise<boolean> {
  if (!to) return false;
  // If a provider refuses the attachments (size limits), the same email is sent again without them.
  // The download links in the email body always work.
  if (attachments.length > 0) {
    if (await sendEmailOnce(to, subject, html, text, attachments)) return true;
    console.error("[email] retrying without attachments");
  }
  return sendEmailOnce(to, subject, html, text, []);
}

async function sendEmailOnce(to: string, subject: string, html: string, text: string, attachments: Attachment[]): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (key && from) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject, html, text, ...(attachments.length ? { attachments: attachments.map((a) => ({ filename: a.name, path: a.url })) } : {}) }),
      });
      if (!res.ok) console.error("[email] Resend refused:", res.status, await res.text().catch(() => ""));
      return res.ok;
    } catch (e) {
      console.error("[email] Resend failed:", e);
      return false;
    }
  }
  const brevoKey = process.env.BREVO_API_KEY;
  const brevoFrom = process.env.BREVO_SENDER_EMAIL;
  if (brevoKey && brevoFrom) {
    try {
      const res = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": brevoKey, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          sender: { name: process.env.BREVO_SENDER_NAME || "Pneuma Store", email: brevoFrom },
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: text,
          ...(attachments.length ? { attachment: attachments.map((a) => ({ name: a.name, url: a.url })) } : {}),
        }),
      });
      if (!res.ok) console.error("[email] Brevo refused:", res.status, await res.text().catch(() => ""));
      return res.ok;
    } catch (e) {
      console.error("[email] Brevo failed:", e);
      return false;
    }
  }
  return false;
}

export async function sendOrderEmail(order: OrderLike, kind: EmailKind, storeName: string, bank?: Record<string, unknown>) {
  const origin = String(order.origin ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
  const items = (Array.isArray(order.items) ? order.items : []) as Array<{ productId?: string; title?: string }>;
  // Free product guides go out with the payment-confirmed email, one per product bought.
  const guides = kind === "paid" && origin ? guidesForItems(items) : [];
  const { subject, html, text } = renderOrderEmail(order, kind, storeName, origin, bank, guides);
  // Attach up to 4 guides (about 3 MB, under the usual 4 MB email limit); every guide is also linked in the email.
  const attachments = guides.slice(0, 4).map((g) => ({ name: g.file.replace(/^\d+_/, ""), url: `${origin}/guides/${encodeURIComponent(g.file)}` }));
  return sendEmail(String(order.email ?? ""), subject, html, text, attachments);
}
