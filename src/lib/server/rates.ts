/** Server-side currency conversion, used when a payment provider only accepts certain currencies (e.g. Paystack: NGN, GHS, ZAR, KES, USD on some accounts). */
const FALLBACK_PER_USD: Record<string, number> = { USD: 1, NGN: 1550, GHS: 15.5, ZAR: 18.2, KES: 129 };
let cache: { at: number; rates: Record<string, number> } | null = null;

export async function perUsd(code: string): Promise<number> {
  const c = code.toUpperCase();
  if (c === "USD") return 1;
  if (!cache || Date.now() - cache.at > 6 * 3_600_000) {
    try {
      const r = await fetch("https://open.er-api.com/v6/latest/USD", { next: { revalidate: 21_600, tags: ["exchange-rates"] } });
      const j = (await r.json()) as { rates?: Record<string, number> };
      if (j.rates) cache = { at: Date.now(), rates: j.rates };
    } catch {
      /* use fallback below */
    }
  }
  return cache?.rates?.[c] ?? FALLBACK_PER_USD[c] ?? 1;
}

/** Converts an amount between two currencies via USD. */
export async function convert(amount: number, from: string, to: string): Promise<number> {
  if (from.toUpperCase() === to.toUpperCase()) return amount;
  const usd = amount / (await perUsd(from));
  return Math.round(usd * (await perUsd(to)) * 100) / 100;
}
