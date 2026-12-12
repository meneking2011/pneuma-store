"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { collection, doc, getDoc, getDocs, setDoc, writeBatch, type WriteBatch } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "../firebase/controlClient";
import { useStore } from "../../components/store/StoreProvider";
import { DEFAULT_SETTINGS } from "../catalog/live";
import { IMPORTED_FEATURED_PRODUCTS, IMPORTED_PRODUCT_SOURCES, IMPORTED_SOLAR_PRODUCTS } from "../catalog/demo";
import { STORE } from "../catalog/settings";
import { mergeAffiliate } from "../affiliate/config";
import type { Draft, Privates } from "./types";
import { OWNER_EMAIL, isOwnerEmail } from "./owner";

/**
 * Control Center data layer.
 *
 * - Edits go to a DRAFT. The draft autosaves to Firestore (`cc_draft/state`) and to this browser,
 *   so closing the tab loses nothing, and you can publish after reopening.
 * - "Publish" copies the draft to the live site (`products/*` and `site_content/live`).
 * - Private data (source URLs, payment secrets) is saved to `cc_private/*` and is never published.
 */

export type AccessState = "loading" | "local" | "signedout" | "notadmin" | "ready";
export type SaveState = "idle" | "saving" | "saved" | "error";

type Ctx = {
  access: AccessState;
  user: User | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  googleSignIn: () => Promise<string | null>;
  resetPassword: (email: string) => Promise<string>;
  saveNow: () => Promise<void>;
  logOut: () => Promise<void>;
  draft: Draft | null;
  privates: Privates;
  edit: (fn: (d: Draft) => Draft) => void;
  editPrivates: (fn: (p: Privates) => Privates) => void;
  unpublished: boolean;
  saveState: SaveState;
  saveError: string;
  publish: () => Promise<string | null>;
  publishing: boolean;
  lastPublished: number | null;
  canPublish: boolean;
};

const C = createContext<Ctx | null>(null);

export function useControl(): Ctx {
  const v = useContext(C);
  if (!v) throw new Error("useControl must be used inside ControlProvider");
  return v;
}

const LOCAL_KEY = "pneuma.cc.draft.v1";
const withDefaults = (d: Draft): Draft => ({ ...d, affiliate: mergeAffiliate((d as Partial<Draft>).affiliate) });
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const EMPTY_PRIVATES: Privates = { sources: {}, secrets: {} };
const LEGACY_IMPORTED_TITLES: Record<string, string> = {
  "tilecc-camping-solar-50000mah": "TiLECC Outdoor Camping Solar 50000mAh Power Bank - 22.5W / PD20W Fast Charging, Detachable Dual Cables, LED Light",
  "generic-black-solar-20000mah": "Black Solar Power Bank 20000mAh with LED Light, Multi Ports & Multi Cables",
  "tilecc-solar-30000mah-four-cables": "TiLECC 30000mAh Solar Power Bank with 4 Built-in Cables - LED Display & Flashlight",
};
const mergeImportedProducts = (products: Draft["products"]) => {
  const importedById = new Map(IMPORTED_SOLAR_PRODUCTS.map((product) => [product.id, product]));
  const existingIds = new Set(products.map((product) => product.id));
  const updated = products.map((product) => {
    const imported = importedById.get(product.id);
    if (!imported || product.title !== LEGACY_IMPORTED_TITLES[product.id]) return product;
    return {
      ...product,
      ...imported,
      imageUrl: product.imageUrl ?? imported.imageUrl,
      video: product.video ?? imported.video,
      videoUrl: product.videoUrl,
      videoAspect: product.videoAspect ?? imported.videoAspect,
      stock: product.stock,
      hidden: product.hidden,
    };
  });
  // Deleted products stay deleted: bundled products are no longer put back into the draft.
  void existingIds;
  return updated;
};
const mergeImportedSources = (sources: Privates["sources"]): Privates["sources"] => ({
  ...IMPORTED_PRODUCT_SOURCES,
  ...sources,
});

type LocalSnapshot = { draft: Draft; privates: Privates; unpublished: boolean };

function readLocal(): LocalSnapshot | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? (JSON.parse(raw) as LocalSnapshot) : null;
  } catch {
    return null;
  }
}

export default function ControlProvider({ children }: { children: ReactNode }) {
  const store = useStore();
  const configured = isFirebaseConfigured();

  const [access, setAccess] = useState<AccessState>(configured ? "loading" : "signedout");

  // Without Firebase there is nothing to sign in to: the preview link (?preview=1) opens the editor in this browser only.
  useEffect(() => {
    if (!configured && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("preview") === "1") {
      queueMicrotask(() => setAccess("local"));
    }
  }, [configured]);
  const [user, setUser] = useState<User | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [privates, setPrivates] = useState<Privates>(EMPTY_PRIVATES);
  const [unpublished, setUnpublished] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [lastPublished, setLastPublished] = useState<number | null>(null);

  const loadedRef = useRef(false);
  const dirtyRef = useRef(false); // there are edits not yet written to Firestore
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 1. Who is signed in, and are they an admin?
  useEffect(() => {
    if (!configured || !auth || !db) return;
    const database = db;
    return onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (!u || !isOwnerEmail(u.email)) {
        // Not signed in, or signed in as someone else (for example a customer account). Only the owner gets in.
        setAccess("signedout");
        return;
      }
      try {
        const snap = await getDoc(doc(database, "admins", u.uid));
        setAccess(snap.exists() ? "ready" : "notadmin");
      } catch {
        setAccess("notadmin");
      }
    });
  }, [configured]);

  // 2. Load the draft once access is granted and the storefront catalogue has loaded (used to seed a first draft).
  useEffect(() => {
    if (loadedRef.current) return;
    if (access !== "ready" && access !== "local") return;
    if (store.loading) return;
    loadedRef.current = true;

    const seed = (): Draft => ({
      products: mergeImportedProducts(clean(store.products)),
      categories: clean(store.categories),
      promos: clean(store.promos),
      payments: clean(store.payments),
      settings: { ...DEFAULT_SETTINGS, currency: STORE.currency, deliveryFee: STORE.deliveryFee, freeDelivery: STORE.freeDelivery },
      reviews: clean(store.reviews),
      affiliate: mergeAffiliate(undefined),
    });

    (async () => {
      const local = readLocal();
      if (access === "ready" && db) {
        try {
          const [d, src, sec] = await Promise.all([
            getDoc(doc(db, "cc_draft", "state")),
            getDoc(doc(db, "cc_private", "sources")),
            getDoc(doc(db, "cc_private", "payments")),
          ]);
          const priv: Privates = {
            sources: (src.exists() ? (src.data().byProduct as Privates["sources"]) : undefined) ?? {},
            secrets: (sec.exists() ? (sec.data().secrets as Privates["secrets"]) : undefined) ?? {},
          };
          setPrivates({ ...priv, sources: mergeImportedSources(priv.sources) });
          if (d.exists()) {
            const data = d.data();
            const { dirty, updatedAt, publishedAt, ...rest } = data as Draft & { dirty?: boolean; updatedAt?: number; publishedAt?: number };
            void updatedAt;
            // A newer local copy (edits made while offline or before saving finished) wins.
            const useLocal = Boolean(local?.unpublished && local.draft);
            const base = useLocal ? local!.draft : (rest as Draft);
            const baseProducts = Array.isArray(base.products) ? base.products : [];
            const liveProducts = !useLocal && !dirty
              ? store.products.filter((product) => !baseProducts.some((draftProduct) => draftProduct.id === product.id))
              : [];
            const products = mergeImportedProducts([...baseProducts, ...liveProducts]);
            const addedImportedProducts = products.length > baseProducts.length;
            setDraft(withDefaults({ ...base, products }));
            setUnpublished(useLocal || Boolean(dirty) || addedImportedProducts);
            dirtyRef.current = useLocal || addedImportedProducts;
            if (useLocal) setSaveState("saving");
            setLastPublished(typeof publishedAt === "number" ? publishedAt : null);
          } else {
            const base = local?.draft ?? seed();
            const products = mergeImportedProducts(base.products);
            const addedImportedProducts = products.length > base.products.length;
            setDraft(withDefaults({ ...base, products }));
            setPrivates({ ...(local?.privates ?? priv), sources: mergeImportedSources(local?.privates?.sources ?? priv.sources) });
            setUnpublished(Boolean(local?.unpublished ?? store.isDemo) || addedImportedProducts);
            dirtyRef.current = true; // write the first draft to Firestore
          }
        } catch {
          const base = local?.draft ?? seed();
          const products = mergeImportedProducts(base.products);
          setDraft(withDefaults({ ...base, products }));
          setPrivates({ ...(local?.privates ?? EMPTY_PRIVATES), sources: mergeImportedSources(local?.privates?.sources ?? {}) });
          setUnpublished(true);
          setSaveError("Could not read the saved draft from Firestore. Showing the copy saved in this browser.");
          setSaveState("error");
        }
      } else {
        const base = local?.draft ?? seed();
        const products = mergeImportedProducts(base.products);
        const addedImportedProducts = products.length > base.products.length;
        setDraft(withDefaults({ ...base, products }));
        setPrivates({ ...(local?.privates ?? EMPTY_PRIVATES), sources: mergeImportedSources(local?.privates?.sources ?? {}) });
        setUnpublished(Boolean(local?.unpublished ?? true) || addedImportedProducts);
        dirtyRef.current = addedImportedProducts;
      }
    })();
  }, [access, store]);

  // 3. Autosave (debounced): browser first, then Firestore.
  const persist = useCallback(
    async (d: Draft, p: Privates, dirty: boolean) => {
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({ draft: d, privates: { ...p, secrets: {} }, unpublished: dirty } satisfies LocalSnapshot));
      } catch {
        /* storage full or blocked; Firestore is the real copy */
      }
      if (access !== "ready" || !db) {
        setSaveState("saved");
        return;
      }
      try {
        const b = writeBatch(db);
        b.set(doc(db, "cc_draft", "state"), { ...clean(d), dirty, updatedAt: Date.now() }, { merge: false });
        b.set(doc(db, "cc_private", "sources"), { byProduct: clean(p.sources) });
        b.set(doc(db, "cc_private", "payments"), { secrets: clean(p.secrets) });
        await b.commit();
        dirtyRef.current = false;
        setSaveState("saved");
        setSaveError("");
      } catch (e) {
        setSaveState("error");
        setSaveError(e instanceof Error ? e.message : "Could not save");
      }
    },
    [access],
  );

  const latest = useRef<{ draft: Draft | null; privates: Privates; unpublished: boolean }>({ draft: null, privates: EMPTY_PRIVATES, unpublished: false });
  useEffect(() => {
    latest.current = { draft, privates, unpublished };
  }, [draft, privates, unpublished]);

  const schedule = useCallback(() => {
    setSaveState("saving");
    dirtyRef.current = true;
    // Write to the browser straight away, so a crash or closed tab within the 700 ms wait loses nothing.
    queueMicrotask(() => {
      const { draft: d0, privates: p0, unpublished: u0 } = latest.current;
      if (!d0) return;
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({ draft: d0, privates: { ...p0, secrets: {} }, unpublished: u0 } satisfies LocalSnapshot));
      } catch {
        /* ignore */
      }
    });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const { draft: d, privates: p, unpublished: u } = latest.current;
      if (d) void persist(d, p, u);
    }, 700);
  }, [persist]);

  // First-draft write after seeding.
  useEffect(() => {
    if (draft && dirtyRef.current) schedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft === null]);

  // Do not lose a pending save when the tab is closed.
  useEffect(() => {
    const flush = () => {
      if (timer.current) clearTimeout(timer.current);
      const { draft: d, privates: p, unpublished: u } = latest.current;
      if (d && dirtyRef.current) {
        try {
          localStorage.setItem(LOCAL_KEY, JSON.stringify({ draft: d, privates: { ...p, secrets: {} }, unpublished: u } satisfies LocalSnapshot));
        } catch {
          /* ignore */
        }
        void persist(d, p, u);
      }
    };
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        flush();
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", warn);
    };
  }, [persist]);

  const edit = useCallback(
    (fn: (d: Draft) => Draft) => {
      setDraft((current) => {
        if (!current) return current;
        const next = fn(current);
        latest.current = { ...latest.current, draft: next, unpublished: true };
        return next;
      });
      setUnpublished(true);
      latest.current.unpublished = true;
      schedule();
    },
    [schedule],
  );

  const editPrivates = useCallback(
    (fn: (p: Privates) => Privates) => {
      setPrivates((current) => {
        const next = fn(current);
        latest.current = { ...latest.current, privates: next };
        return next;
      });
      schedule();
    },
    [schedule],
  );

  const googleSignIn = useCallback(async (): Promise<string | null> => {
    if (!auth) return "Firebase is not connected yet.";
    try {
      const result = await signInWithPopup(auth, new GoogleAuthProvider());
      if (!isOwnerEmail(result.user.email)) {
        await signOut(auth);
        return "That Google account is not allowed here.";
      }
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code.includes("popup-closed") || code.includes("cancelled")) return null;
      if (code.includes("unauthorized-domain")) return `Firebase does not trust this website address yet. In Firebase → Authentication → Settings → Authorized domains, add: ${typeof window !== "undefined" ? window.location.hostname : "your site domain"}`;
      if (code.includes("operation-not-allowed")) return "Google is not switched on: Firebase → Authentication → Sign-in method → Google → Enable → Save.";
      if (code.includes("popup-blocked")) return "Your browser blocked the Google window. Allow pop-ups for this site and try again.";
      if (code.includes("api-key") || code.includes("invalid-api-key")) return "The Firebase web keys in Vercel are missing or wrong (NEXT_PUBLIC_FIREBASE_*). Re-check them and redeploy.";
      return `Google sign-in failed${code ? ` (${code})` : ""}. Send this code to your helper.`;
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<string> => {
    const generic = "If that is the owner email, a password reset link has been sent. Check your inbox.";
    if (!auth) return "Firebase is not connected yet.";
    if (!isOwnerEmail(email)) return generic; // never reveal which emails exist
    try {
      await sendPasswordResetEmail(auth, OWNER_EMAIL);
    } catch {
      /* same message either way */
    }
    return generic;
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!auth) return "Firebase is not connected yet.";
    if (!isOwnerEmail(email)) return "This email is not allowed here.";
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return null;
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (code.includes("invalid-credential") || code.includes("wrong-password") || code.includes("user-not-found")) return "Wrong email or password.";
      if (code.includes("too-many-requests")) return "Too many attempts. Wait a minute and try again.";
      return "Could not sign in. Check your connection and try again.";
    }
  }, []);

  const logOut = useCallback(async () => {
    if (auth) await signOut(auth);
  }, []);

  const saveNow = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    const { draft: d, privates: p, unpublished: u } = latest.current;
    if (d) {
      setSaveState("saving");
      await persist(d, p, u);
    }
  }, [persist]);

  const publish = useCallback(async (): Promise<string | null> => {
    const d = latest.current.draft;
    if (!d) return "Nothing to publish yet.";
    if (access !== "ready" || !db) return "Publishing needs Firebase and a signed-in admin.";
    setPublishing(true);
    try {
      // Make sure the very latest draft is saved first.
      if (timer.current) clearTimeout(timer.current);
      await persist(d, latest.current.privates, true);

      const database = db;
      const existing = await getDocs(collection(database, "products"));
      const keep = new Set(d.products.map((p) => p.id));
      const ops: ((b: WriteBatch) => void)[] = [];
      d.products.forEach((p) => {
        ops.push((b) => b.set(doc(database, "products", p.id), { ...clean(p), status: p.hidden ? "hidden" : "published" }));
      });
      existing.docs.forEach((snap) => {
        if (!keep.has(snap.id)) ops.push((b) => b.delete(snap.ref));
      });
      const publishedAt = Date.now();
      ops.push((b) =>
        b.set(doc(database, "site_content", "live"), {
          categories: clean(d.categories),
          promos: clean(d.promos),
          payments: clean(d.payments),
          settings: clean(d.settings),
          reviews: clean(d.reviews),
          affiliate: clean(mergeAffiliate(d.affiliate)),
          removedProducts: IMPORTED_FEATURED_PRODUCTS.map((p) => p.id).filter((id) => !d.products.some((x) => x.id === id)),
          publishedAt,
        }),
      );
      for (let i = 0; i < ops.length; i += 400) {
        const b = writeBatch(database);
        ops.slice(i, i + 400).forEach((op) => op(b));
        await b.commit();
      }
      await setDoc(doc(database, "cc_draft", "state"), { dirty: false, publishedAt }, { merge: true });
      setUnpublished(false);
      latest.current.unpublished = false;
      setLastPublished(publishedAt);
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({ draft: d, privates: latest.current.privates, unpublished: false } satisfies LocalSnapshot));
      } catch {
        /* ignore */
      }
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Publishing failed.";
    } finally {
      setPublishing(false);
    }
  }, [access, persist]);

  const value = useMemo<Ctx>(
    () => ({
      access,
      user,
      signIn,
      googleSignIn,
      resetPassword,
      saveNow,
      logOut,
      draft,
      privates,
      edit,
      editPrivates,
      unpublished,
      saveState,
      saveError,
      publish,
      publishing,
      lastPublished,
      canPublish: access === "ready",
    }),
    [access, user, signIn, googleSignIn, resetPassword, saveNow, logOut, draft, privates, edit, editPrivates, unpublished, saveState, saveError, publish, publishing, lastPublished],
  );

  return <C.Provider value={value}>{children}</C.Provider>;
}
