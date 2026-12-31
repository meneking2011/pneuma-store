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

type Filter = { field: string; op?: "EQUAL" | "IN" | "GREATER_THAN_OR_EQUAL"; value: unknown };

/** Simple query: documents of a collection matching all filters. Returns each with its id. */
export async function queryDocuments(collection: string, filters: Filter[] = [], max = 1000): Promise<Array<Record<string, unknown> & { _id: string }>> {
  const parts = filters.map((f) => ({
    fieldFilter: {
      field: { fieldPath: f.field },
      op: f.op ?? "EQUAL",
      value: f.op === "IN" ? { arrayValue: { values: (f.value as unknown[]).map(encode) } } : encode(f.value),
    },
  }));
  const where = parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : { compositeFilter: { op: "AND", filters: parts } };
  const res = await fetch(`${base()}:runQuery`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where, limit: max } }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Firestore query failed (${res.status})`);
  const rows = (await res.json()) as Array<{ document?: { name: string; fields?: Record<string, FsValue> } }>;
  return rows.flatMap((r) => (r.document ? [{ _id: r.document.name.split("/").pop() as string, ...decodeFields(r.document.fields ?? {}) }] : []));
}

/**
 * Decreases the public ten-day offer count once per paid order. The order marker and
 * remaining count are committed together, so retried payment webhooks cannot double-count.
 */
export async function consumeTenDayPromoSpot(orderId: string): Promise<void> {
  const sa = serviceAccount();
  if (!sa) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const root = `projects/${sa.project_id}/databases/(default)/documents`;
  const orderName = `${root}/orders/${orderId}`;
  const promoName = `${root}/promo_inventory/ten-day`;
  const headers = await authHeaders();

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const begun = await fetch(`${base()}:beginTransaction`, {
      method: "POST",
      headers,
      body: JSON.stringify({ options: { readWrite: {} } }),
    });
    if (!begun.ok) throw new Error(`Firestore transaction start failed (${begun.status})`);
    const { transaction } = (await begun.json()) as { transaction: string };
    const readInTransaction = async (name: string) => {
      const url = new URL(`https://firestore.googleapis.com/v1/${name}`);
      url.searchParams.set("transaction", transaction);
      const response = await fetch(url, { headers, cache: "no-store" });
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Firestore transaction read failed (${response.status})`);
      return (await response.json()) as { fields?: Record<string, FsValue> };
    };

    const orderDoc = await readInTransaction(orderName);
    const promoDoc = await readInTransaction(promoName);
    if (!orderDoc) return;
    const order = decodeFields(orderDoc.fields ?? {});
    if (order.promoSpotCounted === true) return;
    const promo = decodeFields(promoDoc?.fields ?? {});
    const remaining = typeof promo.remaining === "number" ? Math.max(0, Math.floor(promo.remaining)) : 10;
    const writes = [
      {
        update: { name: orderName, fields: encodeFields({ promoSpotCounted: true }) },
        updateMask: { fieldPaths: ["promoSpotCounted"] },
      },
      {
        update: { name: promoName, fields: encodeFields({ remaining: Math.max(0, remaining - 1) }) },
        updateMask: { fieldPaths: ["remaining"] },
      },
    ];
    const committed = await fetch(`${base()}:commit`, {
      method: "POST",
      headers,
      body: JSON.stringify({ transaction, writes }),
    });
    if (committed.ok) return;
    if (committed.status !== 409 && committed.status !== 400) throw new Error(`Firestore transaction commit failed (${committed.status})`);
  }
  throw new Error("Firestore promo count transaction conflicted repeatedly");
}

/** Atomically adds to number fields (safe when two things happen at once). */
export async function incrementFields(path: string, amounts: Record<string, number>): Promise<void> {
  const sa = serviceAccount();
  if (!sa) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const name = `projects/${sa.project_id}/databases/(default)/documents/${path}`;
  const res = await fetch(`https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents:commit`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({
      writes: [
        {
          transform: {
            document: name,
            fieldTransforms: Object.entries(amounts).map(([fieldPath, n]) => ({
              fieldPath,
              increment: Number.isInteger(n) ? { integerValue: String(n) } : { doubleValue: n },
            })),
          },
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Firestore increment failed (${res.status})`);
}
