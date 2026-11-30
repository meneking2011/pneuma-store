import crypto from "node:crypto";

/**
 * Server-only access to Firebase WITHOUT any extra packages.
 * Needs one environment variable: FIREBASE_SERVICE_ACCOUNT = the service-account JSON
 * (Firebase console → Project settings → Service accounts → Generate new private key), pasted as-is
 * or base64-encoded. It is a secret: put it in Vercel only, never in GitHub.
 */

type ServiceAccount = { client_email: string; private_key: string; project_id: string };

let parsed: ServiceAccount | null | undefined;

export function serviceAccount(): ServiceAccount | null {
  if (parsed !== undefined) return parsed;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) return (parsed = null);
  try {
    const text = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const json = JSON.parse(text) as ServiceAccount;
    json.private_key = json.private_key.replace(/\\n/g, "\n");
    return (parsed = json);
  } catch {
    return (parsed = null);
  }
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");
let cached: { token: string; exp: number } | null = null;

/** OAuth access token for the Firestore REST API (cached for about 55 minutes). */
export async function accessToken(): Promise<string> {
  const sa = serviceAccount();
  if (!sa) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const now = Math.floor(Date.now() / 1000);
  if (cached && cached.exp - 60 > now) return cached.token;

  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: sa.client_email,
      scope: "https://www.googleapis.com/auth/datastore",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600,
    }),
  );
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = signer.sign(sa.private_key).toString("base64url");

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${signature}` }),
  });
  if (!res.ok) throw new Error(`Google token request failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: data.access_token, exp: now + (data.expires_in ?? 3600) };
  return cached.token;
}

/** Checks a Firebase ID token from the browser and returns who it belongs to (or null). */
export async function verifyIdToken(idToken: string | undefined): Promise<{ uid: string; email: string; name: string } | null> {
  const key = process.env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!idToken || !key) return null;
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${key}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { users?: { localId: string; email?: string; displayName?: string }[] };
    const u = data.users?.[0];
    return u ? { uid: u.localId, email: u.email ?? "", name: u.displayName ?? "" } : null;
  } catch {
    return null;
  }
}
