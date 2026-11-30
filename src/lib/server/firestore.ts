import { accessToken, serviceAccount } from "./google";

/** Minimal Firestore REST client for server routes (admin-level access through the service account). */

type FsValue = Record<string, unknown>;

export function encode(v: unknown): FsValue {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  if (typeof v === "object") {
    const fields: Record<string, FsValue> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (val !== undefined) fields[k] = encode(val);
    return { mapValue: { fields } };
  }
  return { stringValue: String(v) };
}

export function decode(v: FsValue): unknown {
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("nullValue" in v) return null;
  if ("timestampValue" in v) return Date.parse(String(v.timestampValue));
  if ("arrayValue" in v) return ((v.arrayValue as { values?: FsValue[] }).values ?? []).map(decode);
  if ("mapValue" in v) return decodeFields((v.mapValue as { fields?: Record<string, FsValue> }).fields ?? {});
  return null;
}

const decodeFields = (fields: Record<string, FsValue>) => Object.fromEntries(Object.entries(fields).map(([k, val]) => [k, decode(val)])) as Record<string, unknown>;
const encodeFields = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined).map(([k, v]) => [k, encode(v)]));

const base = () => {
  const sa = serviceAccount();
  if (!sa) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  return `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents`;
};

const authHeaders = async () => ({ Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" });

export const hasFirestore = () => serviceAccount() !== null;

export async function getDocument(path: string): Promise<Record<string, unknown> | null> {
  const res = await fetch(`${base()}/${path}`, { headers: await authHeaders(), cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Firestore read failed (${res.status})`);
  const doc = (await res.json()) as { fields?: Record<string, FsValue> };
  return decodeFields(doc.fields ?? {});
}

export async function createDocument(collection: string, id: string, data: Record<string, unknown>): Promise<void> {
  const res = await fetch(`${base()}/${collection}?documentId=${encodeURIComponent(id)}`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ fields: encodeFields(data) }),
  });
  if (!res.ok) throw new Error(`Firestore write failed (${res.status})`);
}

/** Updates only the listed top-level fields of an existing document. */
export async function updateDocument(path: string, data: Record<string, unknown>): Promise<void> {
  const mask = Object.keys(data).filter((k) => data[k] !== undefined).map((k) => `updateMask.fieldPaths=${encodeURIComponent(k)}`).join("&");
  const res = await fetch(`${base()}/${path}?${mask}`, {
    method: "PATCH",
    headers: await authHeaders(),
    body: JSON.stringify({ fields: encodeFields(data) }),
  });
  if (!res.ok) throw new Error(`Firestore update failed (${res.status})`);
}
