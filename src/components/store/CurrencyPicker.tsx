"use client";

import { useEffect } from "react";
import { CURRENCIES, setCurrency, startCurrency, useCurrency } from "../../lib/currency/store";

/** Header dropdown: pick any currency to see prices in. Starts on the currency matching the device. */
export default function CurrencyPicker() {
  const { code } = useCurrency();
  useEffect(() => startCurrency(), []);
  const list = CURRENCIES.some((c) => c.code === code) ? CURRENCIES : [{ code, name: code }, ...CURRENCIES];
  return (
    <label className="cur-pick">
      <span className="sr-only">Currency</span>
      <select value={code} onChange={(e) => setCurrency(e.target.value)} aria-label="Display currency">
        {list.map((c) => (
          <option key={c.code} value={c.code}>{c.code} · {c.name}</option>
        ))}
      </select>
    </label>
  );
}
