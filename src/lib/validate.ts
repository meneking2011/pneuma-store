/** Shared checks for forms (used in the browser AND on the server, so bad data cannot be sent around the browser). Each returns "" when fine, otherwise a short message. */

export const cleanPhoneInput = (s: string) => s.replace(/[^\d+\-\s()]/g, "").slice(0, 24);

export function phoneError(s: string, label = "phone number"): string {
  const t = s.trim();
  if (!t) return `Please enter your ${label}.`;
  if (!/^\+?[\d\s\-()]+$/.test(t) || (t.includes("+") && !t.startsWith("+"))) return `The ${label} can only have numbers, spaces and a leading +.`;
  const digits = t.replace(/\D/g, "");
  if (!t.startsWith("+")) return `Start the ${label} with your country code, for example +234 803 123 4567.`;
  if (digits.length < 8 || digits.length > 15) return `That ${label} does not look complete. Use the full number with country code, e.g. +234 803 123 4567.`;
  return "";
}
/** Digits with a leading +, e.g. +2348031234567. */
export const normalizePhone = (s: string) => `+${s.replace(/\D/g, "")}`;

export function emailError(s: string): string {
  const t = s.trim();
  if (!/^[A-Za-z0-9._%+\-]+@[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9\-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/.test(t) || t.length > 160) return "Please enter a valid email address, like name@example.com.";
  return "";
}

export function nameError(s: string, label = "full name"): string {
  const t = s.trim();
  if (t.length < 2) return `Please enter your ${label}.`;
  if (!/^[\p{L}][\p{L}\p{M}'’.\- ]{1,79}$/u.test(t)) return `The ${label} can only have letters, spaces, apostrophes, dots and hyphens.`;
  return "";
}

export function placeError(s: string, label: string, required = true): string {
  const t = s.trim();
  if (!t) return required ? `Please enter your ${label}.` : "";
  if (!/^[\p{L}\p{M}][\p{L}\p{M}0-9'’.,\- ]{1,99}$/u.test(t)) return `The ${label} has characters that are not allowed.`;
  return "";
}

export function addressError(s: string): string {
  const t = s.trim();
  if (t.length < 5) return "Please enter your full delivery address.";
  if (!/[\p{L}]/u.test(t) || !/^[\p{L}\p{M}0-9'’.,#/\- \n]+$/u.test(t)) return "The address has characters that are not allowed.";
  return "";
}

export function postcodeError(s: string): string {
  const t = s.trim();
  if (!t) return "";
  return /^[A-Za-z0-9][A-Za-z0-9 \-]{1,11}$/.test(t) ? "" : "That postcode does not look right.";
}

/** Bank account number or IBAN: letters/numbers, optional spaces or hyphens, 4 to 34 characters. */
export function accountNumberError(s: string): string {
  const t = s.replace(/[\s-]/g, "");
  return /^[A-Za-z0-9]{4,34}$/.test(t) ? "" : "Enter the account number using letters and numbers only (no symbols).";
}
export function routingError(s: string): string {
  const t = s.trim();
  return !t || /^[A-Za-z0-9\- ]{3,14}$/.test(t) ? "" : "Routing / sort code can only have letters, numbers and hyphens.";
}
/** SWIFT/BIC (8 or 11 characters) or IBAN. Optional. */
export function swiftIbanError(s: string): string {
  const t = s.replace(/\s/g, "").toUpperCase();
  if (!t) return "";
  return /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(t) || /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(t) ? "" : "SWIFT/BIC has 8 or 11 characters; an IBAN starts with 2 letters and 2 digits.";
}
export function bankNameError(s: string): string {
  const t = s.trim();
  return t.length >= 2 && /^[\p{L}\p{M}0-9&'’.,()\- ]{2,80}$/u.test(t) ? "" : "Enter the full name of the bank or wallet.";
}

/** First error among the checks, or "". */
export const firstError = (...errs: string[]) => errs.find(Boolean) ?? "";
