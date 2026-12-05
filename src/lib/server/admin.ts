import { getDocument } from "./firestore";
import { verifyIdToken } from "./google";

const OWNER = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "pneumoratech@gmail.com").trim().toLowerCase();

/** True only for the owner email that also has an admins/{uid} document. */
export async function isOwner(idToken?: string): Promise<boolean> {
  const user = await verifyIdToken(idToken);
  if (!user || user.email.trim().toLowerCase() !== OWNER) return false;
  return Boolean(await getDocument(`admins/${user.uid}`).catch(() => null));
}
