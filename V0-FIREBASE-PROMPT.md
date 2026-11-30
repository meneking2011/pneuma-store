# Prompt for V0 / Vercel AI: connect Firebase to Pneumora (copy everything below the line)

---

You are connecting an EXISTING Next.js 16 (App Router, React 19, TypeScript) store called Pneumora to Firebase. The code is already written. **Do not redesign, rename or restructure anything.** Your job is only: (1) set environment variables, (2) publish the security rules, (3) enable the Firebase services, (4) run one build and fix only real build errors. Read `MASTER.md` and `WIRING.md` in the repo root first.

## Hard rules
- Never put API keys, passwords or service-account JSON in the repo or in any file. Only in Vercel Environment Variables.
- Do not add raw card-number inputs. Payments are provider-hosted (Stripe/Paystack checkout pages).
- Do not change the owner email `pneumoratech@gmail.com` or the two-lock admin check (email AND an `admins/{uid}` document).
- Prices are typed in USD (the base currency) and customers are charged in USD. Shoppers only SEE converted prices. Do not change this.

## 1. Firebase services to enable (Firebase console)
- **Authentication** → Sign-in method: enable **Email/Password** and **Google**. Authorized domains: add the Vercel domain and any custom domain.
- **Firestore Database** (production mode). Publish `firestore.rules` from the repo.
- **Storage**. Publish `storage.rules` from the repo.

## 2. Environment variables (Vercel → Settings → Environment Variables, all environments)
Public (browser): `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_SITE_URL` (the live https URL, no trailing slash), `NEXT_PUBLIC_ADMIN_EMAIL` = `pneumoratech@gmail.com`, optional `NEXT_PUBLIC_STORE_CURRENCY` (default USD), `NEXT_PUBLIC_DELIVERY_FEE`.
Secret (server only): `FIREBASE_SERVICE_ACCOUNT` (the whole service-account JSON as one line), `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY`, `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Pneumora <orders@yourdomain.com>`).
Ask the owner for the values. Never print secrets back.

## 3. Every place that needs Firebase (already coded; each just needs the env vars + rules above)

### A. Shopper accounts (Firebase Auth + Firestore) — `src/components/store/CustomerProvider.tsx`, `AuthModal.tsx`
- Sign up / sign in with email + password, Google sign-in, password reset, "continue as guest" (guest = no Firebase user).
- Firestore `users/{uid}`: profile (display name). Updated on sign-up, Google sign-in and in Account → Profile (`updateName`).
- Firestore `users/{uid}/bookmarks/{productId}`: the heart button (`BookmarkButton.tsx`) and `/account/bookmarks`. Guests keep bookmarks in localStorage only.

### B. Orders for members — `src/lib/customer/orders.ts`, `src/app/account/orders/page.tsx`
- Reads Firestore `orders` where `userId == uid` (live). Shows Order ID, Tracking ID, status and the tracking timeline (`OrderTracking.tsx`).

### C. Guest and member order lookup — `src/app/track/page.tsx`, `src/app/api/order-lookup/route.ts`
- Server route reads `orders/{orderId}` with the service account. Customer proves ownership with Order ID + (Tracking ID | checkout email | checkout full name).

### D. Checkout and payments (server, Firestore REST + service account) — `src/app/api/checkout/route.ts`, `src/app/checkout/page.tsx`
- Verifies the shopper's Firebase ID token (Identity Toolkit), re-prices every line from Firestore `products/{id}` (falls back to the built-in starter catalogue), reads `site_content/live` (settings, free-delivery rule, payment methods), creates `orders/{PN-XXXXXXXX}` with `trackingId`, then returns the Stripe / Paystack redirect URL (or bank-transfer success URL).
- Webhooks: `src/app/api/webhooks/stripe/route.ts` and `paystack/route.ts` mark the order paid via `src/lib/server/payments.ts` (`markOrderPaid`). Register these URLs in the providers: `https://<site>/api/webhooks/stripe` and `https://<site>/api/webhooks/paystack`.
- Secrets are read from Vercel env first, else Firestore `cc_private/payments` (admin-only).

### E. Emails — `src/lib/server/email.ts`
- Resend REST API (free tier). Sent when an order becomes paid (`markOrderPaid`), when a bank-transfer order is created ("received"), and when the owner sets tracking to "shipped". Contains store name, logo (`/brand/email-logo.png`), Order ID, Tracking ID, items, totals, Track button. Needs `RESEND_API_KEY` and `EMAIL_FROM` with a domain verified in Resend. Without them, orders still work; no email is sent.

### F. Control Center login and access — `src/lib/control/ControlProvider.tsx`, `src/app/control-center/ControlShell.tsx`
- Login page: email + password, Sign in with Google, Forgot password. No sign-up. Only `pneumoratech@gmail.com` is accepted.
- In Firebase Auth, create that one user (Authentication → Users → Add user) with the owner's chosen password.
- Create Firestore document `admins/{thatUserUid}` with any field (e.g. `role: "owner"`). The Control Center shows the UID if this is missing.

### G. Control Center data (Firestore) — `ControlProvider.tsx`
- Draft autosave: `cc_draft/state` (survives closing the page). "Save now" button forces a save.
- Publish writes `products/{id}` (published products), `site_content/live` (categories, promos/countdowns, payments, settings incl. free-delivery rule, reviews).
- Private data: `cc_private/sources` (product source URLs, never public), `cc_private/payments` (secret keys / webhook secret if the owner prefers storing them here).

### H. Product media uploads (Firebase Storage) — `src/lib/control/upload.ts`, `src/app/control-center/products/[id]/page.tsx`
- Image and spinning-video uploads to `products/**`. Public read, owner-only write (see `storage.rules`).

### I. Orders, customers, tracking in the Control Center — `src/lib/control/data.ts`, `orders/`, `customers/`
- Live read of `orders`. Tracking stage, tracking number and link written to the order. Changing status goes through `src/app/api/admin/order-status/route.ts` (owner-only: verifies ID token, owner email and `admins/{uid}`), which also sends the paid / shipped email.

### J. Analytics — `src/components/store/AnalyticsTracker.tsx`, `src/app/api/track/route.ts`, Control Center → Analytics
- Browser batches page visits and clicks to `/api/track`; server adds IP and writes one `analytics_batches` document per batch. Admin reads them live.

### K. Storefront live content — `src/lib/firebase/products.ts`, `siteContent.ts`, `StoreProvider.tsx`
- Public read of published `products`, `site_content/live`, `reviews`. If Firebase is not connected the site falls back to the built-in starter catalogue.

## 4. Check
1. Run a build; fix only genuine TypeScript/build errors in the smallest way possible and tell the owner what you changed.
2. Sign in at `/control-center` as the owner; confirm Save now and Publish work and an image uploads.
3. Create a shopper account, bookmark a product, place a bank-transfer test order, open `/track` with its IDs, confirm the order shows in Control Center → Orders.
4. Report back in plain language what passed and what still needs the owner (keys, Resend domain, webhooks).
