"use client";

import { useEffect } from "react";
import { CURRENCIES, setCurrency, startCurrency, useCurrency } from "../../lib/currency/store";

/** Header currency pill: shows just the code (like "USD ⌄"); tapping opens the full list of currencies. */
export default function CurrencyPicker() {
  const { code } = useCurrency();
  useEffect(() => startCurrency(), []);
  const list = CURRENCIES.some((c) => c.code === code) ? CURRENCIES : [{ code, name: code }, ...CURRENCIES];
  return (
    <label className="cur-pick">
      <span className="cur-face" aria-hidden="true">{code} <i>▾</i></span>
      <select value={code} onChange={(e) => setCurrency(e.target.value)} aria-label="Display currency">
        {list.map((c) => (
          <option key={c.code} value={c.code}>{c.code} · {c.name}</option>
        ))}
      </select>
    </label>
  );
}
