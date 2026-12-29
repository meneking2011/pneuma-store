"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  GoogleAuthProvider,
  browserPopupRedirectResolver,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../../lib/firebase/client";

/**
 * Shopper accounts (separate from the Control Center owner login).
 * Email + password, Google, or "continue as guest". Signed-in shoppers get a profile (`users/{uid}`),
 * bookmarks (`users/{uid}/bookmarks/{productId}`) and order tracking. Guests keep everything in this browser only.
 */

type Ctx = {
  /** True once Firebase has told us whether someone is signed in. */
  ready: boolean;
  user: User | null;
  guest: boolean;
  /** Name to display: what the shopper signed up with, or their Google name. */
  name: string;
  configured: boolean;
  bookmarks: Set<string>;
  toggleBookmark: (productId: string) => void;
  authOpen: boolean;
  openAuth: (next?: string) => void;
  closeAuth: () => void;
  signUp: (name: string, email: string, password: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  google: () => Promise<string | null>;
  reset: (email: string) => Promise<string>;
  continueAsGuest: () => void;
  logOut: () => Promise<void>;
  updateName: (name: string) => Promise<string | null>;
  /** Go to checkout, asking the shopper to sign in or continue as guest first. */
  checkout: () => void;
};

const C = createContext<Ctx | null>(null);

export function useCustomer(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useCustomer must be used inside CustomerProvider");
  return v;
}

const GUEST_KEY = "pneuma.guest";
const BOOKMARK_KEY = "pneuma.bookmarks";

const errorText = (e: unknown): string => {
  const code = (e as { code?: string }).code ?? "";
  if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "Wrong email or password.";
  if (code.includes("email-already-in-use")) return "An account with this email already exists. Try signing in.";
  if (code.includes("weak-password")) return "Choose a password with at least 6 characters.";
  if (code.includes("invalid-email")) return "That email address does not look right.";
  if (code.includes("too-many-requests")) return "Too many attempts. Wait a minute and try again.";
  if (code.includes("popup-blocked")) return "Your browser blocked the Google window. Allow pop-ups and try again.";
  if (code.includes("operation-not-allowed")) return "This sign-in method is unavailable right now. Please try another way, or contact us for assistance.";
  if (code.includes("unauthorized-domain")) return "Sign-in is unavailable from here right now. Please try again later, or contact us for assistance.";
  if (code.includes("api-key")) return "Sign-in is unavailable right now. Please try again later, or contact us for assistance.";
  return "Something went wrong. Please try again, or contact us for assistance.";
};

export default function CustomerProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const configured = isFirebaseConfigured();
  const [ready, setReady] = useState(!configured);
  const [user, setUser] = useState<User | null>(null);
  const [guest, setGuest] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [next, setNext] = useState<string | undefined>();
  const [localMarks, setLocalMarks] = useState<string[]>([]);
  const [cloudMarks, setCloudMarks] = useState<string[]>([]);
  const [nameOverride, setNameOverride] = useState("");
  const userId = user?.uid ?? null;

  useEffect(() => {
    let guestSession = false;
    let bookmarks: string[] = [];
    try {
      guestSession = sessionStorage.getItem(GUEST_KEY) === "1";
    } catch {
      /* storage unavailable */
    }
    try {
      const raw = localStorage.getItem(BOOKMARK_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) bookmarks = parsed.filter((x): x is string => typeof x === "string");
    } catch {
      /* storage unavailable */
    }
    queueMicrotask(() => {
      setGuest(guestSession);
      setLocalMarks(bookmarks);
    });
  }, []);

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
      if (u) {
        try {
          sessionStorage.removeItem(GUEST_KEY);
        } catch {
          /* ignore */
        }
        setGuest(false);
        if (db) {
          // Keep the profile document up to date (name, email, photo).
          void setDoc(
            doc(db, "users", u.uid),
            { name: u.displayName ?? "", email: u.email ?? "", photoURL: u.photoURL ?? "", lastLoginAt: serverTimestamp() },
            { merge: true },
          ).catch(() => undefined);
        }
      }
    });
  }, []);

  // Bookmarks of a signed-in shopper live in Firestore; everyone else keeps them in this browser.
  useEffect(() => {
    if (!userId || !db) {
      queueMicrotask(() => setCloudMarks([]));
      return;
    }
    return onSnapshot(
      collection(db, "users", userId, "bookmarks"),
      (snap) => setCloudMarks(snap.docs.map((d) => d.id)),
      () => setCloudMarks([]),
    );
  }, [userId]);

  const bookmarks = useMemo(() => new Set(userId && db ? cloudMarks : localMarks), [userId, cloudMarks, localMarks]);

  const toggleBookmark = useCallback(
    (productId: string) => {
      if (userId && db) {
        const ref = doc(db, "users", userId, "bookmarks", productId);
        if (cloudMarks.includes(productId)) void deleteDoc(ref).catch(() => undefined);
        else void setDoc(ref, { at: serverTimestamp() }).catch(() => undefined);
        return;
      }
      setLocalMarks((cur) => {
        const nextMarks = cur.includes(productId) ? cur.filter((x) => x !== productId) : [...cur, productId];
        try {
          localStorage.setItem(BOOKMARK_KEY, JSON.stringify(nextMarks));
        } catch {
          /* ignore */
        }
        return nextMarks;
      });
    },
    [userId, cloudMarks],
  );

  const finish = useCallback(() => {
    setAuthOpen(false);
    if (next) router.push(next);
    setNext(undefined);
  }, [next, router]);

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      if (!auth) return "Sign-in is unavailable right now. Please try again later, or contact us for assistance.";
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) {
          await updateProfile(cred.user, { displayName: name.trim() });
          setNameOverride(name.trim());
          if (db) await setDoc(doc(db, "users", cred.user.uid), { name: name.trim(), email: cred.user.email ?? "", createdAt: serverTimestamp() }, { merge: true }).catch(() => undefined);
        }
        finish();
        return null;
      } catch (e) {
        return errorText(e);
      }
    },
    [finish],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!auth) return "Sign-in is unavailable right now. Please try again later, or contact us for assistance.";
      try {
        await signInWithEmailAndPassword(auth, email.trim(), password);
        finish();
        return null;
      } catch (e) {
        return errorText(e);
      }
    },
    [finish],
  );

  const google = useCallback(async () => {
    if (!auth) return "Sign-in is unavailable right now. Please try again later, or contact us for assistance.";
    try {
      await signInWithPopup(auth, new GoogleAuthProvider(), browserPopupRedirectResolver);
      finish();
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code.includes("popup-closed") || code.includes("cancelled")) return null;
      return errorText(e);
    }
  }, [finish]);

  const reset = useCallback(async (email: string) => {
    const generic = "If an account exists for that email, a reset link is on its way.";
    if (!auth || !email.trim()) return generic;
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      /* same message either way */
    }
    return generic;
  }, []);

  const continueAsGuest = useCallback(() => {
    try {
      sessionStorage.setItem(GUEST_KEY, "1");
    } catch {
      /* ignore */
    }
    setGuest(true);
    finish();
  }, [finish]);

  const logOut = useCallback(async () => {
    try {
      sessionStorage.removeItem(GUEST_KEY);
    } catch {
      /* ignore */
    }
    setGuest(false);
    setNameOverride("");
    if (auth) await signOut(auth);
  }, []);

  const updateName = useCallback(
    async (name: string) => {
      if (!auth?.currentUser) return "Sign in first.";
      try {
        await updateProfile(auth.currentUser, { displayName: name.trim() });
        setNameOverride(name.trim());
        if (db) await setDoc(doc(db, "users", auth.currentUser.uid), { name: name.trim() }, { merge: true });
        return null;
      } catch {
        return "Could not save your name. Try again.";
      }
    },
    [],
  );

  const openAuth = useCallback((nextPath?: string) => {
    setNext(nextPath);
    setAuthOpen(true);
  }, []);
  const closeAuth = useCallback(() => {
    setAuthOpen(false);
    setNext(undefined);
  }, []);

  const checkout = useCallback(() => {
    if (user || guest) router.push("/checkout");
    else openAuth("/checkout");
  }, [user, guest, router, openAuth]);

  const name = nameOverride || user?.displayName || (user?.email ? user.email.split("@")[0] : "");

  const value = useMemo<Ctx>(
    () => ({ ready, user, guest, name, configured, bookmarks, toggleBookmark, authOpen, openAuth, closeAuth, signUp, signIn, google, reset, continueAsGuest, logOut, updateName, checkout }),
    [ready, user, guest, name, configured, bookmarks, toggleBookmark, authOpen, openAuth, closeAuth, signUp, signIn, google, reset, continueAsGuest, logOut, updateName, checkout],
  );

  return <C.Provider value={value}>{children}</C.Provider>;
}
