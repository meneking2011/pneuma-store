# Pneuma Store - MASTER.md

**Project:** Pneuma Store, a global immersive dropshipping store.
**Range:** Sleep, Back & Neck Recovery + Solar & Power. One catalogue, sold worldwide.
**Repo:** https://github.com/meneking2011/pneuma-store (Vercel project `pneuma-store`, auto-builds from `main`)
**Last updated by:** Claude, 2026-11-29

## Rules (do not break)
- Read this file first. Update it after every change.
- No API keys in code or GitHub. Supplier keys live in Firestore only. Payment secrets live on the server only.
- No country, Nigeria, US, NGN or USD wording in the UI. One store currency, set by env var, shown as a symbol only.
- Never capture raw card numbers on this site. Card entry happens on the payment provider's hosted page.
- Mobile and desktop layouts differ but share the same UX/UI. Every 3D/motion piece has a fallback (poster image, reduced motion).
- Theme: navy #050A1F, blue #2563EB, cyan #22D3EE, violet #8B5CF6, peach #FDBA74. Plus Jakarta Sans headlines, Inter body.

## Status (honest)
The uploaded archive contents were pushed to GitHub `main` in commit `f07cbd6`; `src/app/globals.css` is preserved, and the requested legacy folders were already absent. The Vercel project is linked to this repository's `main` branch, with the Next.js preset, automatic/default build settings, and Node.js 26.x. The production build and deployment succeeded for `main` (`f07cbd6`); the deployment is Ready at `https://pneuma-store-delta.vercel.app`. Vercel Authentication currently protects the `.vercel.app` deployment URLs.

## What exists
- **Hero** (`components/store/HeroVortex.tsx`): the supplied vortex video as the background; four product videos emerge from its eye, rotate (baked in the video), grow and drift left, fade before the copy. Swipe left speeds the drift; rotation never changes. Name, price and a glass Add to cart ride under each product (visible while it is large). Hover slows the drift so the button is easy to hit. Reduced motion or no WebGL: still posters.
- **Transparent product video** (`AlphaVideo.tsx`): each product is an opaque mp4/webm with colour on the left half and matte on the right; a small WebGL shader rebuilds transparency and adds a mirrored reflection. Works on Safari. Verified in headless Chromium with the pillow clip.
- **Media** (`public/media`): `vortex.*`, and `products/<slug>.mp4|.webm|-poster.png` for neck-pillow, solar-power-bank, solar-lantern, solar-fan. Backgrounds removed with OpenCV GrabCut; small edge artefacts remain (fan frame 4, pillow suction cups). Vortex loop crossfades its last 24 frames into the first.
- **Backdrop** (`backdrop/SiteBackdrop.tsx`): fixed WebGL aurora + glossy floor on every page.
- **Pages:** `/` (hero, scroll dive, featured tilt cards, two collection panels), `/shop` (perspective carousel + filters + tilt grid), `/collections/[key]` (`sleep-recovery`, `solar`), `/product/[slug]`, `/checkout` (`/cart` redirects there), cart drawer, short footer.
- **Checkout:** contact + address, then payment choice: Credit/debit card (pick Visa, Mastercard, Verve, American Express, Other), Stripe, Paystack, PayPal. It POSTs ids/options/quantities to `NEXT_PUBLIC_CHECKOUT_ENDPOINT` and redirects to the returned `{ url }`. Without that endpoint it shows "Payments are not connected yet". The server MUST re-price the order from Firestore. Server code does not exist yet.
- **Catalogue:** live from Firestore `products` (published). If empty, 4 demo products show with a "Demo catalogue" pill. Replace them from Admin (not built). Field map is in `lib/catalog/map.ts`: `price`, `collection`, `video`, `videoAspect`, `imageUrl`, `variants`, `benefits`, `stock`.

## Env vars (Vercel, all optional)
- `NEXT_PUBLIC_STORE_CURRENCY` default `USD` (symbol shown only; set to your real store currency)
- `NEXT_PUBLIC_FREE_DELIVERY_OVER` default `100`
- `NEXT_PUBLIC_DELIVERY_FEE` default `8`
- `NEXT_PUBLIC_CHECKOUT_ENDPOINT` your payment-session endpoint
- Firebase web config keys as already used by `lib/firebase/client.ts`

## Delete from the repo when uploading
`src/components/three/` (whole folder), `src/app/collections/[country]/`, `src/app/globals.css` stays (do not delete).

## Known risks / next
1. The production build passed on Vercel for commit `f07cbd6` (Next.js 16.4.6; TypeScript completed). Browser verification remains limited: deployment URLs require Vercel Authentication, and the local agent browser could not create a WebGL context for the scroll-dive scene.
2. DiveStage still talks about a pillow with illustrative layers; revisit copy for the solar range.
3. Hero timing and positions (`journey()` in HeroVortex) need tuning on real devices.
4. Not built: Admin + product import, Firebase project connection, payment server (Stripe/Paystack/PayPal sessions + webhooks), order storage.
5. A `v0` branch exists unmerged.
6. Free plugins worth adding: Firebase (MCP), Figma, Stripe (test mode), Sentry/Vercel Analytics.

## Change log

- 2026-11-29 (v0): Uploaded archive contents to GitHub `main` (`f07cbd6`), kept `src/app/globals.css`, confirmed the requested old folders were absent, set the existing Vercel project to the Next.js preset with automatic build defaults (Node 26.x), and verified a successful production build/deployment at `https://pneuma-store-delta.vercel.app`. Vercel Authentication protects the `.vercel.app` URL.
