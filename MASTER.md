# Pneuma Store - MASTER.md

**Project:** Pneuma Store  
**Goal:** Cinematic immersive 3D dropshipping store. Sleep, Back & Neck Recovery (global) + Solar Power / Smart Home for Nigeria.  
**Repo:** https://github.com/meneking2011/pneuma-store  
**Team:** ChatGPT | Claude | Grok | v0  
**Last updated by:** Grok  
**Date:** 2026-11-26

---

## Verified Status (Truth)

- **Repo created:** Yes. Empty Next.js-ready repo initialized with README.
- **MASTER.md:** Created (this file).
- **Codebase:** None yet. No Next.js app, no Firebase config, no components, no Firestore schema implemented.
- **Products:** None. Firestore empty (not yet set up). No static products anywhere.
- **Admin / Import:** Not started.
- **Design system / Figma:** Not started.
- **3D / Motion:** Not started.

**Nothing is "done" beyond repo + this tracking file.**

---

## What Grok just did

1. Confirmed GitHub connection.
2. Created repository `pneuma-store` under `meneking2011` (public, auto-initialized).
3. Created initial `MASTER.md` as the single source of truth.

---

## Exact Next Task (for any AI)

**Immediate next step:** Scaffold the Next.js 16 + TypeScript + Tailwind project structure + Firebase setup (env vars only, no keys in repo) + basic folder architecture so the other AIs have a clean base to build on.

Do **not** hardcode products. Do **not** invent progress.

After scaffolding, update this MASTER.md with:
- Files created
- What is verified working
- Exact next task

---

## Project Rules (Never Violate)

- All products, prices, images, collections, banners come from Firestore only.
- No `const products = [...]` anywhere.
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
