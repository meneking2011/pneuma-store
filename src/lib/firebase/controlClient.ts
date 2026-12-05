import { getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { firebaseConfig, firebaseConfigured } from "./client";

/**
 * The Control Center has its OWN Firebase sign-in, separate from the shop.
 * A second named Firebase app keeps its own saved session, so:
 *  - signing in to the shop as a customer does not sign you out of the Control Center (and the other way round);
 *  - the Control Center only ever acts as the owner account.
 * Same project, same database; only the login session is separate.
 */
const controlApp = firebaseConfigured ? (getApps().find((a) => a.name === "control") ?? initializeApp(firebaseConfig, "control")) : null;
export const auth = controlApp ? getAuth(controlApp) : null;
export const db = controlApp ? getFirestore(controlApp) : null;
export const storage = controlApp ? getStorage(controlApp) : null;
export const isFirebaseConfigured = () => controlApp !== null;
