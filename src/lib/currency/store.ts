"use client";

import { useCallback, useSyncExternalStore } from "react";
import { STORE } from "../catalog/settings";

/**
 * Display currency.
 * - Prices are ENTERED in the base currency (STORE.currency, USD by default) and customers are CHARGED in it.
 * - Shoppers SEE prices in their own currency: guessed from the device language/time zone, changeable from the
 *   dropdown in the header, remembered on the device.
 * - Rates come from a free public feed (open.er-api.com, no key) and are cached for 12 hours.
 *   If the feed cannot be reached, the built-in approximate rates below are used.
 */

export const CURRENCIES: { code: string; name: string }[] = [
  { code: "USD", name: "US Dollar" }, { code: "EUR", name: "Euro" }, { code: "GBP", name: "British Pound" },
  { code: "NGN", name: "Nigerian Naira" }, { code: "GHS", name: "Ghanaian Cedi" }, { code: "KES", name: "Kenyan Shilling" },
  { code: "ZAR", name: "South African Rand" }, { code: "EGP", name: "Egyptian Pound" }, { code: "MAD", name: "Moroccan Dirham" },
  { code: "XOF", name: "West African CFA Franc" }, { code: "XAF", name: "Central African CFA Franc" }, { code: "TZS", name: "Tanzanian Shilling" },
  { code: "UGX", name: "Ugandan Shilling" }, { code: "CAD", name: "Canadian Dollar" }, { code: "AUD", name: "Australian Dollar" },
  { code: "NZD", name: "New Zealand Dollar" }, { code: "JPY", name: "Japanese Yen" }, { code: "CNY", name: "Chinese Yuan" },
  { code: "HKD", name: "Hong Kong Dollar" }, { code: "SGD", name: "Singapore Dollar" }, { code: "INR", name: "Indian Rupee" },
  { code: "PKR", name: "Pakistani Rupee" }, { code: "BDT", name: "Bangladeshi Taka" }, { code: "IDR", name: "Indonesian Rupiah" },
  { code: "MYR", name: "Malaysian Ringgit" }, { code: "PHP", name: "Philippine Peso" }, { code: "THB", name: "Thai Baht" },
  { code: "VND", name: "Vietnamese Dong" }, { code: "KRW", name: "South Korean Won" }, { code: "AED", name: "UAE Dirham" },
  { code: "SAR", name: "Saudi Riyal" }, { code: "QAR", name: "Qatari Riyal" }, { code: "ILS", name: "Israeli Shekel" },
  { code: "TRY", name: "Turkish Lira" }, { code: "CHF", name: "Swiss Franc" }, { code: "SEK", name: "Swedish Krona" },
  { code: "NOK", name: "Norwegian Krone" }, { code: "DKK", name: "Danish Krone" }, { code: "PLN", name: "Polish Zloty" },
  { code: "CZK", name: "Czech Koruna" }, { code: "HUF", name: "Hungarian Forint" }, { code: "RON", name: "Romanian Leu" },
  { code: "UAH", name: "Ukrainian Hryvnia" }, { code: "RUB", name: "Russian Ruble" }, { code: "BRL", name: "Brazilian Real" },
  { code: "MXN", name: "Mexican Peso" }, { code: "ARS", name: "Argentine Peso" }, { code: "CLP", name: "Chilean Peso" },
  { code: "COP", name: "Colombian Peso" }, { code: "PEN", name: "Peruvian Sol" },
];

/** Approximate units per 1 USD. Only used if the live feed is unreachable. */
const FALLBACK_PER_USD: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.78, NGN: 1500, GHS: 15, KES: 129, ZAR: 18, EGP: 49, MAD: 10, XOF: 600, XAF: 600, TZS: 2600, UGX: 3700,
  CAD: 1.37, AUD: 1.52, NZD: 1.65, JPY: 150, CNY: 7.2, HKD: 7.8, SGD: 1.34, INR: 83, PKR: 278, BDT: 110, IDR: 15700, MYR: 4.7,
  PHP: 56, THB: 35, VND: 25000, KRW: 1350, AED: 3.67, SAR: 3.75, QAR: 3.64, ILS: 3.7, TRY: 32, CHF: 0.88, SEK: 10.5, NOK: 10.7,
  DKK: 6.9, PLN: 4, CZK: 23, HUF: 360, RON: 4.6, UAH: 40, RUB: 92, BRL: 5, MXN: 17, ARS: 900, CLP: 940, COP: 3900, PEN: 3.8,
};

const REGION_TO_CURRENCY: Record<string, string> = {
  US: "USD", GB: "GBP", NG: "NGN", GH: "GHS", KE: "KES", ZA: "ZAR", EG: "EGP", MA: "MAD", TZ: "TZS", UG: "UGX",
  SN: "XOF", CI: "XOF", BJ: "XOF", TG: "XOF", ML: "XOF", BF: "XOF", NE: "XOF", CM: "XAF", GA: "XAF", CG: "XAF", TD: "XAF",
  CA: "CAD", AU: "AUD", NZ: "NZD", JP: "JPY", CN: "CNY", HK: "HKD", SG: "SGD", IN: "INR", PK: "PKR", BD: "BDT", ID: "IDR",
  MY: "MYR", PH: "PHP", TH: "THB", VN: "VND", KR: "KRW", AE: "AED", SA: "SAR", QA: "QAR", IL: "ILS", TR: "TRY", CH: "CHF",
  SE: "SEK", NO: "NOK", DK: "DKK", PL: "PLN", CZ: "CZK", HU: "HUF", RO: "RON", UA: "UAH", RU: "RUB", BR: "BRL", MX: "MXN",
  AR: "ARS", CL: "CLP", CO: "COP", PE: "PEN",
  DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", NL: "EUR", BE: "EUR", AT: "EUR", PT: "EUR", IE: "EUR", FI: "EUR", GR: "EUR",
  LU: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR", LT: "EUR", MT: "EUR", CY: "EUR", HR: "EUR",
};

const TZ_TO_CURRENCY: Record<string, string> = {
  "Africa/Lagos": "NGN", "Africa/Accra": "GHS", "Africa/Nairobi": "KES", "Africa/Johannesburg": "ZAR", "Africa/Cairo": "EGP",
  "Africa/Casablanca": "MAD", "Asia/Kolkata": "INR", "Asia/Calcutta": "INR", "Asia/Dubai": "AED", "Asia/Tokyo": "JPY",
  "Asia/Shanghai": "CNY", "Asia/Singapore": "SGD", "Asia/Manila": "PHP", "Asia/Jakarta": "IDR", "Asia/Karachi": "PKR",
  "Europe/London": "GBP", "Europe/Zurich": "CHF", "Australia/Sydney": "AUD", "Australia/Melbourne": "AUD",
  "America/Toronto": "CAD", "America/Vancouver": "CAD", "America/Sao_Paulo": "BRL", "America/Mexico_City": "MXN",
};

const LS_CODE = "pneuma.currency";
const LS_RATES = "pneuma.rates";
const RATES_TTL = 12 * 3600 * 1000;

type State = { code: string; perUsd: Record<string, number> };
let state: State = { code: STORE.currency, perUsd: FALLBACK_PER_USD };
const listeners = new Set<() => void>();
let started = false;

const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

/** 1 unit of the base currency expressed in the display currency. */
function factor(s: State): number {
  const base = s.perUsd[STORE.currency] ?? 1;
  const to = s.perUsd[s.code];
  return to && base ? to / base : 1;
}

function guess(): string {
  try {
    const langs = [...(navigator.languages ?? []), navigator.language];
    for (const l of langs) {
      const region = l?.split("-")[1]?.toUpperCase();
      if (region && REGION_TO_CURRENCY[region]) return REGION_TO_CURRENCY[region];
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz && TZ_TO_CURRENCY[tz]) return TZ_TO_CURRENCY[tz];
  } catch {
    /* keep the base currency */
  }
  return STORE.currency;
}

/** Starts detection and the rate feed once, in the browser. Safe to call many times. */
export function startCurrency() {
  if (started || typeof window === "undefined") return;
  started = true;
  // Only a currency the visitor picked by hand is remembered. Otherwise it follows where they are right now (by IP address),
  // so it changes by itself when they travel or relocate. The browser's language is only the instant first guess.
  let manual = "";
  try {
    manual = localStorage.getItem(LS_CODE) || "";
  } catch {
    manual = "";
  }
  let code = manual || guess();
  if (!state.perUsd[code]) code = STORE.currency;
  set({ code });
  if (!manual) {
    fetch("/api/geo", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { country?: string }) => {
        const c = d.country ? REGION_TO_CURRENCY[d.country.toUpperCase()] : undefined;
        if (c && state.perUsd[c]) set({ code: c });
      })
      .catch(() => undefined);
  }

  let cached: { at: number; rates: Record<string, number> } | null = null;
  try {
    cached = JSON.parse(localStorage.getItem(LS_RATES) || "null");
  } catch {
    cached = null;
  }
  if (cached && cached.rates && Date.now() - cached.at < RATES_TTL) {
    set({ perUsd: { ...FALLBACK_PER_USD, ...cached.rates } });
    return;
  }
  fetch("https://open.er-api.com/v6/latest/USD")
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then((d: { rates?: Record<string, number> }) => {
      if (!d.rates) return;
      set({ perUsd: { ...FALLBACK_PER_USD, ...d.rates } });
      try {
        localStorage.setItem(LS_RATES, JSON.stringify({ at: Date.now(), rates: d.rates }));
      } catch {
        /* cache unavailable */
      }
    })
    .catch(() => undefined);
}

export function setCurrency(code: string) {
  if (!state.perUsd[code]) return;
  try {
    localStorage.setItem(LS_CODE, code);
  } catch {
    /* choice not remembered */
  }
  set({ code });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const getState = () => state;

function fmt(amount: number, currency: string): string {
  try {
    const digits = new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2;
    const rounded = Number(amount.toFixed(digits));
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: Number.isInteger(rounded) ? 0 : digits,
      maximumFractionDigits: digits,
    }).format(rounded);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

/** Prices shown to shoppers: converted into the chosen display currency. */
export function useCurrency() {
  const s = useSyncExternalStore(subscribe, getState, getState);
  const f = factor(s);
  const format = useCallback((baseAmount: number) => fmt(baseAmount * f, s.code), [f, s.code]);
  return { code: s.code, base: STORE.currency, converted: s.code !== STORE.currency, format, setCode: setCurrency };
}

/** Amount in the base currency, exactly as entered by the owner (used in the Control Center and for charging). */
export const formatBase = (amount: number) => fmt(amount, STORE.currency);
