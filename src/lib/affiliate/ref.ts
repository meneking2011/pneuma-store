/** The visitor's referral code, remembered in this browser. */
const KEY = "pneuma.ref";
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
export function getRef(): string {
  try {
    return cleanCode(localStorage.getItem(KEY) || "");
  } catch {
    return "";
  }
}
export function setRef(code: string) {
  try {
    const c = cleanCode(code);
    if (c) localStorage.setItem(KEY, c);
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
