/**
 * The ONE account allowed into the Control Center. An email address is not a secret.
 * Change it with the NEXT_PUBLIC_ADMIN_EMAIL environment variable, and change OWNER in firestore.rules to match.
 * The password is never stored in the code: it lives only in Firebase Authentication.
 */
export const OWNER_EMAIL = (process.env.NEXT_PUBLIC_ADMIN_EMAIL || "pneumoratech@gmail.com").trim().toLowerCase();
export const isOwnerEmail = (email?: string | null) => Boolean(email) && email!.trim().toLowerCase() === OWNER_EMAIL;
