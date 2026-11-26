# Pneuma Store - MASTER.md

**Project:** Pneuma Store  
**Goal:** Cinematic immersive 3D dropshipping store. Sleep, Back & Neck Recovery (global) + Solar Power / Smart Home for Nigeria.  
**Repo:** https://github.com/meneking2011/pneuma-store  
**Team:** ChatGPT | Claude | Grok | v0  
**Last updated by:** ChatGPT  
**Date:** 2026-11-26

---

## Verified Status (Truth)

- **Repo:** Public GitHub repository initialized.
- **Application scaffold:** Next.js 16 + React + TypeScript + Tailwind CSS 4 source scaffold committed.
- **Firebase foundation:** Client SDK initialization, Firestore published-product live subscription helper, Firebase Hosting source configuration, and default-deny Firestore / Storage rules added.
- **Storefront:** Initial responsive Pneuma-branded visual shell added. It contains no product cards or hardcoded catalogue records.
- **Products:** No products created. Firestore is not connected/configured until a Firebase project and local environment values are supplied. Storefront must remain empty until real published documents exist.
- **Admin / Import:** Not implemented.
- **Payments:** Not implemented.
- **3D / Motion:** Dependencies are present in the manifest; no production 3D scene, exploded model, GSAP choreography, or Lenis integration is implemented.
- **Design system / Figma:** Initial CSS tokens and typography are present; Figma frames are not created.
- **Build verification:** Not run. Do not claim the app builds or deploys until dependencies are installed and checks pass.

**Verified scope:** Source files exist for the initial foundation. Live Firebase operation, Hosting deployment, and production build remain unverified.

---

## What ChatGPT just did

1. Re-read MASTER.md before making changes.
2. Inspected main branch root and confirmed it contained only MASTER.md and README.md; no application source was present.
3. Added the Next.js 16 / React / TypeScript / Tailwind CSS 4 scaffold, responsive Pneuma-branded starter page, Firebase client setup, Firestore published-product subscription helper, Firebase Hosting configuration, and default-deny security rules.
4. Added .env.example with variable names only. No API keys, supplier credentials, payment secrets, or service-account data were added.
5. Kept catalogue data empty; no fake products, prices, images, or banners were introduced.

### Files created or changed

- package.json
- tsconfig.json
- next.config.ts
- postcss.config.mjs
- eslint.config.mjs
- .gitignore
- .env.example
- src/app/layout.tsx
- src/app/page.tsx
- src/app/globals.css
- src/lib/firebase/client.ts
- src/lib/firebase/products.ts
- firebase.json
- firestore.rules
- storage.rules
- README.md
- MASTER.md

---

## Exact Next Task

**Set up and verify the Firebase project connection** (Firebase Web App config in local environment only; initialize Firestore, Auth, and Storage; confirm the Hosting target). Keep all secrets out of GitHub. Then implement the Firestore-backed content and collection layer so the homepage can render real published content with onSnapshot and a genuine empty state.

Do not implement supplier import or payment flows until the Firebase foundation is verified.

---

## Project Rules (Never Violate)

- All products, prices, images, collections, banners come from Firestore only.
- No const products = [...] anywhere.
- Supplier API keys live in Firestore only, never in GitHub or code.
- Stack is locked: Next.js + Tailwind + R3F + GSAP + Lenis + Firebase (Hosting + Firestore + Auth + Functions + Storage). No Supabase, no Vercel Hosting.
- Payments: Paystack (NGN) + Stripe (USD).
- Design: Deep navy #050A1F, blue #2563EB, cyan #22D3EE, violet #8B5CF6, peach #FDBA74. Plus Jakarta Sans + Inter.
- Cinematic layered depth, glassmorphism, parallax, exploded 3D views on hero + product only.

---

## Sitemap (Target)

Home / Shop / Collection (Nigeria | US) / Product / Cart / Checkout / Order Success / Admin / Admin Import

---

## Firestore Collections (Target)

products | imported_products | suppliers | collections | orders | order_items | customers | site_content | settings

---

**End of MASTER.md**
