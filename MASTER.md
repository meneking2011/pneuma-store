# Pneuma Store — MASTER.md

> **This is the single source of truth.** Any person or AI agent (Claude, Grok, ChatGPT, v0, a human developer) must read this whole file before touching the project, and must update the "Status" and "Change log" sections when they finish. If the code and this file disagree, verify the code, then fix this file.

Last updated: 2026-12-12 (update 11) by v0.

---

## 0. Start here (60-second summary)

- **What it is:** Pneuma, a premium, cinematic, 3D-feeling **global dropshipping store**. Two product ranges: **Sleep, Back & Neck Recovery** and **Solar & Power**. One catalogue, sold worldwide. No country-specific anything.
- **Owner:** a non-developer founder (timezone Africa/Lagos). Wants an award-level immersive website, built with **free tools only**, and wants plain-language explanations.
- **Repo:** https://github.com/meneking2011/pneuma-store (branch `main` is the live branch).
- **Hosting:** Vercel project `pneuma-store` in team `meneking24-5194s-projects` is connected to `meneking2011/pneuma-store` and deploys `main`. Its current production alias is https://pneuma-store-delta.vercel.app. `https://pneuma-store.vercel.app` is not attached to this project or listed as an alias in the current team; its mapping in the prior Vercel account is unverified. `firebase.json` also has a Firebase Hosting block (`source: "."`); the founder's other account already serves a `.web.app` site that way.
- **State of the code:** the storefront built and deployed on Vercel (first build). The **Control Center** (admin) was added afterwards and has **not been built or run yet** (only syntax-parsed). First job: push, read the Vercel build log, fix errors (section 9).
- **Not built yet:** payment server, order creation at checkout, product import (CSV/supplier), a polished sign-in page, Firebase project hookup in this repo's env vars.
- **Golden rules:** no API keys in code or GitHub; never collect raw card numbers on our site; every 3D/motion feature needs a fallback; mobile and desktop layouts differ but feel like the same product.

---

## 1. Vision and brand

- **Hero idea:** a full-screen swirling blue/violet **vortex** (a supplied video). Products **emerge from the eye of the vortex**, rotate, hover, grow and drift **left** toward the headline, then fade before reaching the text. Swiping left speeds up the drift (rotation speed never changes). Name and price sit directly under each product; there are **no cards or borders** in the hero; the Add to cart button is **glass**.
- **Other pages:** reuse the vortex/aurora colours with a glossy mirrored floor, glass cards, 3D-tilting clickable cards, and a perspective carousel with a "selected" panel plus filters (inspired by the founder's reference images 4 and 5).
- **Hero copy (fixed):** "Reimagine Your Comfort" / "Premium solutions for better sleep, stronger posture and a healthier you." / button "Explore Collection →" / trust items "Premium Quality", "Fast Delivery", "Secure Checkout".
- **Colours:** navy `#050A1F`, blue `#2563EB`, cyan `#22D3EE`, violet `#8B5CF6`, peach `#FDBA74`. **Fonts:** Plus Jakarta Sans (headlines), Inter (body).
- **Layouts:** a deliberately different mobile layout and desktop layout, same UX and same UI language.
- **Footer:** must stay **short** (copyright + two links). The founder explicitly asked to remove long footers and "unnecessary information".

## 2. Hard requirements (from the founder)

1. **Global store.** Remove/avoid all mention of Nigeria, NGN, the United States, USD or any country toggle. One store currency, set by environment variable, shown as a symbol only.
2. **Payments:** the customer chooses. Offer **Credit/debit card** (then pick the network: Visa, Mastercard, Verve, American Express, Other), **Stripe**, **Paystack**, **PayPal**. **Never** build raw card-number inputs on our pages (PCI). Card entry happens on the provider's hosted page.
3. **Products come from Firestore** (live). The founder allowed **fake demo products** until real ones are added from Admin.
4. **No secrets in GitHub or code.** Supplier API keys live in Firestore (admin-only), payment secrets live on the server only.
5. **Free tools only** (Firebase free tier, Vercel, GitHub, free MCP connectors).
6. **Fallbacks:** reduced-motion and no-WebGL users still get a good page (posters instead of video, CSS gradient instead of shader).
7. **Admin (future):** Shopify-style import (CSV/URL/supplier), edit prices/titles/media, publish/unpublish.
8. Keep this MASTER.md updated and copy-pasteable for the next agent.

## 3. Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 (only `@import "tailwindcss"` is used; the styling is hand-written CSS) · GSAP + ScrollTrigger · Lenis (smooth scroll) · React Three Fiber + drei + three (only used by the scroll-dive section) · Firebase (Firestore live `onSnapshot`; Auth, Storage, Functions, Hosting planned) · raw WebGL for the backdrop and product-video shader · Vercel for hosting.

Planned: Stripe, Paystack, PayPal server-side session creation; Firebase Functions or Next.js route handlers for that.

## 4. File map (what each file does)

```
MASTER.md                        this file
firestore.rules                  Firestore security (public read of published data; everything else admin-only)
tools/cutout.py                  background-removal script used to make the product clips (see section 7)
public/media/vortex.mp4|.webm|-poster.jpg        the founder's vortex video (seamless loop, used as-is)
public/media/products/<slug>.mp4|.webm|-poster.png   transparent product clips (colour|matte side by side)

src/app/layout.tsx               fonts, global CSS, providers, backdrop, header, footer, drawer, demo pill
src/app/globals.css              original base styles from the first scaffold (do not delete)
src/app/store.css                ALL new storefront styles; loaded after globals.css so it wins
src/app/page.tsx                 Home: hero, scroll dive, featured tilt cards, two collection panels
src/app/shop/page.tsx            Shop (renders ShopView)
src/app/collections/[key]/page.tsx   key = "sleep-recovery" | "solar"
src/app/product/[slug]/page.tsx  Product page (transparent video, options, qty, Add to cart / Buy now)
src/app/checkout/page.tsx        Checkout form + payment method choice
src/app/cart/page.tsx            redirects to /checkout

src/components/backdrop/SiteBackdrop.tsx   fixed WebGL aurora + glossy floor behind every page
src/components/backdrop/shaders.ts         the GLSL (also contains a vortex function; currently unused, aurora only)
src/components/store/HeroVortex.tsx        the hero (video background + flying products + swipe boost)
src/components/store/AlphaVideo.tsx        plays a transparent product clip via WebGL shader + reflection
src/components/store/StoreProvider.tsx     cart + live catalogue (Firestore, demo fallback) + drawer state
src/components/store/ProductCard.tsx       3D-tilting glass card
src/components/store/ShopView.tsx          perspective carousel + filters + grid
src/components/store/HomeFeatured.tsx      4 featured cards on the home page
src/components/store/CartDrawer.tsx        slide-in bag
src/components/store/SiteHeader.tsx, Footer.tsx, DemoNotice.tsx, ProductArt.tsx, useCapabilities.ts
src/components/immersive/*                 Lenis smooth scroll + the sticky 560vh "dive" section (R3F, from the first build)
src/lib/catalog/types.ts, settings.ts, helpers.ts, map.ts, demo.ts   product + category types, store settings, money format, Firestore mapping, demo products
src/lib/catalog/live.ts                  promos/countdown maths, payment config, settings, demo reviews: what the Control Center publishes to site_content/live
src/components/store/PromoBar.tsx        top banner with rotating messages and (looping) countdown
src/components/store/StoreChrome.tsx     storefront frame (backdrop, header, footer, drawer, tracker); skipped on /control-center
src/components/store/AnalyticsTracker.tsx + src/app/api/track/route.ts   page-view/click tracking; server reads the visitor IP and writes to Firestore
src/app/control-center/*                 the Control Center (admin): home, orders, products (+[id] editor), categories, customers, analytics, marketing, reviews, payments, settings
src/lib/control/ControlProvider.tsx      auth gate, draft autosave (Firestore + browser), publish, private data
src/lib/control/data.ts, types.ts, upload.ts   orders + analytics hooks (demo fallback), shared types, Storage upload
src/lib/firebase/client.ts, products.ts, siteContent.ts              Firebase init + live subscriptions
```

## 5. Data model (Firestore)

Public read is allowed **only** where noted; everything else requires a Firebase Auth user with custom claim `admin: true` (set with the Admin SDK).

- `products/{id}` — public read only if `status == "published"`. Fields used by the storefront: `title`, `slug`, `tagline`, `description`, `collection` (`"sleep-recovery"` or `"solar"`), `price` (number, store currency), `accent` (hex), `variants` (string[]), `benefits` (string[]), `stock` (number), `imageUrl` (transparent PNG), `video` (path **without extension**, the site loads `.mp4` then `.webm`), `videoAspect` (product width ÷ height, see section 7), `status`.
- `reviews/{id}` — public if `status == "published"`: `name`, `rating`, `body`.
- `site_content/home` — public: `heroPosterUrl`, `layerLabels`.
- `collections/{id}` — public (reserved).
- `suppliers`, `imported_products`, `orders`, `customers`, `settings` — admin only (not built yet).
- **Control Center data (all admin-only):** `admins/{uid}` (existence = admin; created by hand), `cc_draft/state` (the whole draft: products, categories, promos, payments, settings, reviews, `dirty`, `publishedAt`), `cc_private/sources` (`byProduct[id] = {sourceUrl, note}`: where each product was found; never published), `cc_private/payments` (`secrets`: payment secret keys; never published), `orders/{id}` (`number, createdAt, customerName, email, productId, productTitle, imageUrl, amount, method, status`), `analytics_batches/{id}` (public CREATE only; `ip, deviceId, ua, country, at, events[{t,type,path,label}]`).
- **Published by the Publish button:** every draft product is written to `products/{id}` with `status` `"published"` (or `"hidden"` when switched off); products deleted in the draft are deleted live; everything else goes to `site_content/live` (`categories, promos, payments, settings, reviews, publishedAt`).
- Product extra fields: `collection` is any category slug; `videoUrl` (uploaded clip URL, wins over `video`); `videoMode` `"matte"` or `"key"`; `hidden`.
- If Firestore has **zero** published products (or is not configured), the site shows the bundled catalogue from `src/lib/catalog/demo.ts` (no on-screen "demo" label: the founder asked for none on the storefront). Curated solar and recovery products are appended to non-empty live catalogues and remain checkout fallbacks.

## 6. Environment variables (set in Vercel → Settings → Environment Variables)

| Name | Default | Meaning |
|---|---|---|
| `NEXT_PUBLIC_STORE_CURRENCY` | `USD` | BASE currency: prices are typed in it and customers are charged in it. Shoppers SEE converted prices (see 8d). |
| `NEXT_PUBLIC_DELIVERY_FEE` | `8` | Flat delivery fee (base currency). Free delivery is NOT an env var: the owner picks a rule in Control Center → Settings. |
| `RESEND_API_KEY`, `EMAIL_FROM` | none | **SECRET.** Order emails via Resend (free tier). `EMAIL_FROM` like `Pneumora <orders@yourdomain.com>` on a domain verified in Resend. |
| `NEXT_PUBLIC_SITE_URL` | auto | Live address for payment return links (optional). |
| `NEXT_PUBLIC_ADMIN_EMAIL` | `pneumoratech@gmail.com` | The ONE email allowed into the Control Center. Must match `OWNER` in `firestore.rules`/`storage.rules`. |
| `FIREBASE_SERVICE_ACCOUNT` | none | **SECRET (Vercel only).** Firebase service-account JSON (or base64). Lets server routes read prices, save orders and read payment secrets. |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY` | none | **SECRET (Vercel only).** Optional: the same keys can be saved in Control Center → Payments; env vars win. |
| `NEXT_PUBLIC_FIREBASE_*` | empty | Firebase web config. Read `src/lib/firebase/client.ts` for the exact names. Without them the site runs in demo mode. |

Secrets (Stripe secret key, Paystack secret key, PayPal secret, Firebase Admin key) **never** go in the repo or `NEXT_PUBLIC_` variables. They belong in server-only env vars.

## 7. Media pipeline (how the videos were made)

The founder supplied 5 mp4 files: **#1 = the vortex**, **#2–5 = rotating products** (neck pillow, solar power bank, solar lantern, solar fan), all on plain backgrounds.

- **Vortex:** used exactly as supplied, re-encoded to `vortex.mp4` (H.264) and `vortex.webm` (VP9) plus a poster. The last 24 frames are crossfaded into the first so the loop has no jump.
- **Products:** background removed with OpenCV GrabCut (`tools/cutout.py <input.mp4> <slug> [peel]`; `peel` removes bright floor patches and suits dark products; the fan was run without it). Output per product: `<slug>.mp4` and `<slug>.webm`, where the **left half is the colour (premultiplied) and the right half is a greyscale matte**, plus a transparent `<slug>-poster.png`. The script prints `crop w h frames aspect`: the **aspect** goes into the product's `videoAspect`.
- **Why side-by-side instead of alpha WebM:** alpha WebM/HEVC is unreliable on Safari/iOS. `AlphaVideo.tsx` rebuilds transparency in a tiny WebGL shader (and draws the mirrored reflection), which works everywhere WebGL works.
- Current `videoAspect` values: neck-pillow 1.0, solar-power-bank 1.7793, solar-lantern 0.7241, solar-fan 0.4834.
- Known cosmetic flaws: slight edge ragged-ness on the fan in one frame, pillow suction cups. A better cut-out (e.g. a proper matting model) would improve it.
- To add a new product video: run the script, put the three outputs in `public/media/products/`, then create the product (later in Admin) with `video`, `imageUrl`, `videoAspect`. (Later: move media to Firebase Storage and store full URLs.)

## 8. Status (be honest, update this)

| Area | State |
|---|---|
| Storefront, checkout, affiliates, and Control Center | Update 11 adds an edge-cached public catalog route, on-device unread counters for orders and affiliate events, an affiliate starter kit, and refreshed account/order/checkout and Control Center data handling. `pnpm run typecheck`, targeted ESLint, and mobile route/API checks passed locally. Vercel builds from `main`; live payment and Firebase publishing flows remain unverified. |
| Cloudinary uploads | Unsigned upload code is configured to use the provided cloud name and preset; live upload not exercised. |
| Firebase | Environment variables are available. Project rules, auth setup, and live data operations have not been verified in this session. |
| Payments | Server routes are included. Live provider payments remain untested. PayPal is not built. |
| GitHub | `main` is the production source branch; Vercel deploys from `main`. |


## 8b. Control Center (admin) — how it works

Route: `/control-center` (named "Control Center"; hidden from search engines; no storefront header/footer). Sections: Home, Orders, Products, Categories, Customers, Analytics, Marketing, Reviews, Payments, Settings. A top bar shows save status and the **Publish to live site** button.

- **Drafts and publishing.** Every edit autosaves (about 0.7 s later) to Firestore `cc_draft/state` and to this browser's localStorage, so closing the tab loses nothing and you can publish after reopening (even from another device when Firebase is connected). The live site only changes when **Publish** is pressed. Publish writes `products/*` and `site_content/live`, then clears the "unpublished" flag. The storefront listens live, so it updates without a redeploy.
- **Preview mode.** If Firebase env vars are missing, the Control Center still opens (no sign-in), edits stay in this browser only, uploads and publishing are disabled and a banner says so.
- **Products.** Existing/demo products are loaded into the draft the first time, so all of them are editable. Add product form: name, short line, description, price, stock, category (existing or "create new"), options, benefits, accent colour, visible toggle, **image upload** (floats and turns in 3D in the hero when there is no video), **video upload** (plays in the hero; "plain background: remove automatically" uses a colour-key shader, or choose "already transparent" for our side-by-side format), and a **private "where you found it" URL + note**. That URL appears only in the Control Center (Products list and Orders), never on the site, because it lives in `cc_private/sources`.
- **Orders.** Table with order number, customer, product (image), product ID, amount, payment method, status (editable), and the private source URL. Shows demo rows (marked) until real orders exist. Nothing creates orders yet (payments are not built).
- **Analytics.** Every page view and click is counted (repeat visits from the same device count every time) with the visitor IP (read on the server from `x-forwarded-for`), a random per-device ID (localStorage), country (Vercel header) and the clicked label. Views: totals, visits per IP, repeat visits per device, top pages, top clicks, latest activity, range filter. Events are batched (one Firestore doc per batch of up to 50 events, via `/api/track`). Uses the public web API key and a create-only rule. The page reads the latest 400 batches, which is fine for a demo; move to aggregated counters or an analytics service for scale. Demo data is shown (marked) until real events exist. IPs are personal data in some countries; add a privacy notice.
- **Marketing.** Banner messages with optional countdown to a date, or a **loop** (restarts every N hours from a chosen start). Multiple active messages rotate every 6 s. Expired non-looping countdowns hide themselves.
- **Reviews.** Feed the "Inside the reviews" part of the home dive. Until real ones are published, three sample reviews show there (unlabelled by request; replace them with real customer words).
- **Payments.** Switch Stripe / Paystack / PayPal / card on or off, edit names and instructions, save public keys (published) and **secret keys (private, never published)**, configure card networks, and add **manual bank transfer** details (shown at checkout when enabled). Checkout reads this config. Real charging still needs the payment server (section 9, step 5).
- **Settings.** Store name, currency code, delivery fee, free-delivery threshold (published and applied by `applySettings()`).
- **Sign-in.** A plain email+password screen (Firebase Auth) exists because publishing needs a signed-in admin. A polished sign-in page is still planned for later. A signed-in user who is not an admin sees step-by-step instructions plus their user ID.

### One-time setup to switch the Control Center on (non-developer steps)
1. Firebase console → create/open the project → Build → **Authentication** → Sign-in method → enable **Email/Password** → Users → **Add user** (your email + password). Copy that user's **User UID**.
2. Build → **Firestore Database** → create it if needed → add collection `admins` → add a document whose **Document ID is the User UID** (any field, e.g. `role` = `owner`).
3. Build → **Storage** → get started (needed for image/video uploads).
4. Deploy the rules from this repo: `firestore.rules` and `storage.rules` (Firebase console → Rules tabs → paste, Publish; or `firebase deploy --only firestore:rules,storage`).
5. Add the six `NEXT_PUBLIC_FIREBASE_*` values (Project settings → Your apps → Web app config) to Vercel → Environment Variables, then redeploy. Also add the Vercel domain under Authentication → Settings → Authorized domains.
6. Open `/control-center`, sign in, edit, press **Publish**.


## 8c. Brand, shopper accounts, and the payment server

**Brand.** The business name on the logo is **PNEUMORA** (earlier drafts said "Pneuma"; visible text now says Pneumora). Assets: `public/brand/logo.png` (original), `mark.png` (transparent swoosh "P"), `wordmark.png` (transparent text); favicons `src/app/icon.png`, `apple-icon.png`, `favicon.ico` (mark on navy). `components/store/Brand.tsx` renders mark + wordmark (wordmark hidden on phones) in the header, auth pop-up, Control Center sign-in and sidebar. Open Graph image = `logo.png`.

**Control Center login (owner only).** One email (`pneumoratech@gmail.com`), password, "Sign in with Google" (rejected unless that exact account) and "Forgot password?" (sends the reset link only to the owner email, shows the same message for any address). **No sign-up exists.** The password is **never in the code, GitHub or this file**: it lives only in Firebase Authentication (create the user in the Firebase console with the owner email and chosen password). Defence in depth: (1) UI rejects other emails, (2) `firestore.rules` and `storage.rules` require `token.email == owner` **and** an `admins/{uid}` document, so even a stranger who registers that email first cannot read or write admin data. The owner password was shared in chat once: change it after first sign-in. A top-bar **Save now** button forces an immediate draft save (autosave also runs). Uploads (product image/video) are always enabled and work as soon as Firebase Storage is connected.

**Shopper accounts** (`components/store/CustomerProvider.tsx`, `AuthModal.tsx`, `src/app/account/*`). Pressing **Checkout** in the bag opens a pop-up: sign in, create account (name, email, password), **Continue with Google**, forgot password, or **Continue as guest**. Guests proceed with nothing saved (bookmarks stay in the browser). Signed-in shoppers get a profile (`users/{uid}`: name, email, photo), which also updates from Google. Avatar: the Google photo if there is one, otherwise the initial. Header shows the avatar (or "Sign in"). Account area: `/account` (profile, edit name, sign out), `/account/orders` (Pending / Past orders with a tracking timeline: placed → payment → preparing → shipped → out for delivery → delivered, with carrier link and number), `/account/bookmarks` (hearts on product cards and product pages; stored in `users/{uid}/bookmarks/{productId}` when signed in). Firebase Auth needs Email/Password and Google providers enabled, and the site domain under Authorized domains.

**Payment server.** `src/lib/server/*` talks to Firestore through the REST API using a service account (no extra npm packages; JWT signed with node `crypto`).
- `POST /api/checkout`: validates the customer, **re-prices every item from Firestore** (falls back to the bundled demo products only if the product doc does not exist), computes delivery from published settings, then by method: **stripe/card** → Stripe Checkout Session (hosted page), **paystack** → transaction initialize, **bank** → pending order and bank details page, **paypal** → "not connected" error. Creates `orders/{id}` (status `pending`, `trackingStage` `placed`, items, customer, amount, `userId` if signed in) and returns `{url, number}`; the browser redirects to the provider. Return page: `/checkout/success?order=…`.
- `POST /api/webhooks/stripe` (verifies `Stripe-Signature` HMAC) and `/api/webhooks/paystack` (verifies `x-paystack-signature`) mark the order `paid`.
- Secrets: env var first, else Firestore `cc_private/payments.secrets` (`stripe`, `stripe_webhook`, `paystack`).
- **What Stripe needs to work:** secret key, webhook signing secret, the webhook endpoint registered in Stripe, and `FIREBASE_SERVICE_ACCOUNT`. The publishable key is stored but not needed for hosted Checkout. Control Center → Payments lists these steps with the exact webhook URLs.
- Admin → Orders → **Manage**: ship-to address, items, tracking stage/number/link (customers see it live).
- Not built: guest order lookup page, PayPal, refunds, emails, stock decrement.

## 8d. Currency, delivery rules, order IDs and emails (session 4)

- **Currency:** `src/lib/currency/store.ts`. Base currency = `STORE.currency` (USD). Display currency is guessed from the browser language/time zone, changeable in the header dropdown (`CurrencyPicker.tsx`), remembered in localStorage. Rates: free feed `open.er-api.com` cached 12 h, with built-in approximate fallback. Storefront uses `useCurrency().format`; Control Center uses `formatBase` (no conversion). Checkout shows a note that the charge is in the base currency.
- **Free delivery:** `src/lib/catalog/delivery.ts` (shared by storefront and `/api/checkout`). Modes: `none` (default), `all`, `item_count`, `product`, `cart_total`. Set only in Control Center → Settings → Delivery, then Publish. Cart drawer shows a hint only when a rule is on.
- **IDs:** each order gets **Order ID** `PN-XXXXXXXX` (also the Firestore doc id) and **Tracking ID** `TRK-XXXXXXXXXX`. Shown in account orders, success page, email. `/track` (+ `/api/order-lookup`) finds an order with Order ID + (Tracking ID | checkout email | checkout full name); works for guests and members; the device remembers orders in localStorage `pneuma.myorders`.
- **Emails:** `src/lib/server/email.ts` (Resend REST). Sent on paid (`markOrderPaid`), bank-transfer order created, and when tracking is set to shipped. Logo: `public/brand/email-logo.png`. Owner status changes go through `/api/admin/order-status` (owner + admins doc check).
- **Control Center has no demo data** any more (orders, customers, analytics start empty). The starter catalogue (4 products) is still the first draft so something exists to edit.
- **Wiring prompt for V0/Vercel AI:** `V0-FIREBASE-PROMPT.md` lists every Firebase touchpoint.
- **Speed:** the scroll-dive loads lazily (`LazyDive.tsx`), hero video preloads metadata only, product images decode async.

## 9. How to continue (do in this order)

1. **Get a clean build of the Control Center.** The storefront already deployed once on Vercel. Push the new code, read the Vercel build log and fix errors. Likely trouble spots: `ControlProvider.tsx` (Firebase types, `satisfies`), `control-center/products/[id]/page.tsx`, `data.ts`, `api/track/route.ts`.
2. **Look at it in a browser** (desktop and a real phone). Tune the hero: `journey()` and `LOOP_SECONDS` in `HeroVortex.tsx` control path, scale, fade and speed. Check the product labels line up under the products and the Add to cart button is clickable (hovering slows the drift to help).
3. **Remove from the repo** anything left over from the old build: the whole folder `src/components/three/` and `src/app/collections/[country]/` if they still exist (they are not used any more).
4. **Connect Firebase** using the one-time setup in section 8b (the founder's other account already has a Firebase project; reuse it). Then test: sign in, edit a product, Publish, confirm the live site changes; upload an image and a video; check Analytics fills; check the private source URL never appears on the public site or in the `products` documents.
5. **Payments:** the server is written (section 8c): `/api/checkout`, `/api/webhooks/stripe`, `/api/webhooks/paystack`. Remaining: test with Stripe TEST keys end to end (pay, webhook marks paid, order shows in Control Center and in the shopper's account); build PayPal; email confirmations; refunds.
6. **Admin extras:** Shopify-style CSV/URL import, supplier keys screen, a polished sign-in page, creating orders from checkout (bank transfer first), email notifications, discount codes (marketing currently = banner + countdown only).
7. **Polish:** light, airy sections after the dive; update dive copy for both ranges; real GLB models if wanted; accessibility pass; performance pass (four videos decode on the home hero; check low-end phones).

## 10. Design guardrails for whoever edits the UI

- Do not add borders/cards inside the hero. Keep hero text: left on desktop, top on mobile.
- Keep `backdrop-filter` off any element that has `transform-style: preserve-3d` children (it flattens 3D). The tilt card puts its blur on a child layer `.tc-bg` for that reason.
- `body` background must stay transparent so the fixed backdrop shows; `html` carries the navy fallback.
- Do not put `overflow:hidden` on a wrapper around the sticky dive section (it breaks `position: sticky`); use `overflow-x: clip` on `body` instead.
- `globals.css` styles every `<footer>`; the cart drawer footer is overridden in `store.css` for that reason.
- Only one currency; format money with `formatMoney()` (never hard-code symbols).
- Anything animated must respect `prefers-reduced-motion` (use `useCapabilities()`).

## 11. Hosting and handoff

- **Source of truth is the GitHub repo.** Vercel is just a build/host target and can be swapped without losing anything but environment variables and domains.
- The repository was moved to Vercel project `pneuma-store` in `meneking24-5194s-projects`. The current team's production deployment is Git-linked to `meneking2011/pneuma-store` on `main` and uses `pneuma-store-delta.vercel.app`. The earlier chat requested a move from another Vercel account; `pneuma-store.vercel.app` is not in the current project's domain or alias list, so its current mapping remains unverified until the prior account is accessible.
- Note: Vercel's free **Hobby** plan is intended for personal, non-commercial use. A store taking real payments will need a paid plan eventually; check Vercel's current terms.
- The Firebase plan in the original brief mentioned Firebase Hosting, and `firebase.json` has `"hosting": {"source": "."}` (Firebase's framework-aware Next.js hosting, which usually needs the Blaze plan). The founder's other account already serves a `.web.app` site that way. Decision pending; staying on Vercel is simplest, with Firebase for data, auth and storage. Do not run both hosts at once.
- GitHub branches: `main` and `v0/pneuma-store-development-29fd9c7d` (two small v0 commits: a `pnpm-lock.yaml`, `public/images/recovery-gun.svg` and a hero tweak, all superseded). Ignore or delete the v0 branch.

## 12. Working agreements with the founder

- Explain things in plain language; short answers; say honestly what is unverified.
- Never claim "builds" or "deployed" without having seen a real build log.
- Do not paste secrets into chat. If an access token is offered, suggest using the platform's integration instead.
- List any free plugins/connectors that would help (Firebase, Figma, Stripe test mode, Vercel, Sentry or Vercel Analytics).
- Ask before using paid or credit-consuming features (e.g. AI image generation).

## 13. History (why things are the way they are)

1. Project started as a multi-AI build (ChatGPT, Claude, Grok, v0). A scaffold was committed (Next.js 16 + Firebase foundation, empty state, no demo products).
2. Claude added Lenis + GSAP scroll-dive with an R3F exploded model, a Firestore reviews chapter and the security rules.
3. Founder asked for the vortex hero, products emerging from it, a glassy floor, tilting cards, different mobile layout, and permitted demo products.
4. Claude wrote an R3F-model-based version, then the founder supplied real videos and changed direction: use the vortex video exactly, use the product videos with backgrounds removed, make the store global, shorten the footer, let customers pick Stripe/other methods and card networks. The R3F product models were deleted and the current video-based storefront written.
5. A `v0` branch exists on GitHub, unmerged; review before reuse.

## 14. Change log

- 2026-12-12 (v0, update 11): added an edge-cached public catalog route, on-device unread counters for orders and affiliate events, an affiliate starter kit, and the matching storefront/Control Center updates. Kept the earlier callback-free `fetchPublishedProducts()` fix. TypeScript, targeted ESLint, and local route/API checks passed; Vercel deploys from `main`.
- 2026-12-07 (v0, update 9): storefront now keeps published product names, prices, and other editable fields instead of overwriting them with bundled catalog values; a clean Control Center draft is reconciled with published products missing from it; vortex cycles through all visible products once per loop and keeps names, prices, and add-to-cart labels visible for longer.
- 2026-12-07 (v0, update 8): added six recovery products with locally bundled transparent cutouts and private supplier links; bundled product catalogues join live products as fallbacks; vortex video plays at 0.9× and each product journey lengthened from 20 to 23 seconds. Prices remain USD base prices, shoppers see location-based conversion, and shipping stays separate.
- 2026-11-30 (Claude, session 4): currency auto-detect + header dropdown; owner-set free-delivery rules; Order ID + Tracking ID, `/track`, Resend emails with logo; owner-only order-status route; demo values removed from Control Center; deeper/glassier/larger hero Add to cart; lazy-loaded dive; `V0-FIREBASE-PROMPT.md`. Unbuilt, untested.

- 2026-11-29 (Claude, session 3): Pneumora logo + favicons + Brand component; owner-only Control Center login (email/password, Google, reset; rules hardened); Save-now button, uploads always enabled; shopper accounts (modal at Checkout, Google, guest, profile, bookmarks, order tracking); server payments (`/api/checkout`, Stripe + Paystack webhooks, bank transfer, order tracking editor in admin); `WIRING.md` added with the prompt for Vercel. Unbuilt.

- 2026-11-29 (Claude, session 2): Control Center added (`/control-center`), dynamic categories, uploaded image/video products (plain-background keying), promo/countdown banner with loop, visitor analytics (`/api/track`), demo reviews in the immersive section, hero Add to cart button made larger (46px tall, 14px text), all demo labels removed from the storefront, checkout reads published payment methods (incl. bank transfer), new `firestore.rules` and `storage.rules` (admins collection). Unbuilt.
- 2026-11-29 (Claude): global-store rewrite, video hero, `AlphaVideo`, new pages, checkout UI, new `store.css`, media added, MASTER.md rewritten, `tools/cutout.py` added. Unbuilt.
- 2026-11-27 (Claude): scroll-dive, Lenis, rules, reviews.
- Earlier: scaffold by the other agents (commit fc7250a).

## Affiliate programme (added Dec 5)
**What it does:** any signed-in shopper can join at `/affiliate` (name + WhatsApp) and gets a code like AMARA10 and a link `/?ref=AMARA10`. `/ref/CODE` is the invite page. A visit through the link is remembered in the browser (`pneuma.ref`) and counted as a click. At checkout (guests too) the shopper can enter a code; it is verified on the server and gives the buyer discount.
**Statuses of a referral:** `pending` (order placed, not paid) → `unpaid` (order paid; commission owed) → `paid` (you paid the affiliate). Cancelled orders earn nothing.
**Commission:** % of the sale after the buyer discount. Standard 10%, 15% after 20 paid sales, leaderboard ranks (default 20/17/15%). The affiliate always gets the best rate that applies. All editable in Control Center → Marketing → Affiliate programme (press Publish).
**Where affiliates see things:** `/affiliate/dashboard` (clicks, referred, not-paid-yet, paid orders, earned, unpaid, paid, rank, payout account with Confirm), `/affiliate/leaderboard`.
**Where you see things:** Control Center → Affiliates: list, owed totals, full payout account details, week filter, Mark as paid (date + method).
**Data (Firestore):** `affiliates/{uid}`, `affiliate_codes/{CODE}` (server only), `referrals/{orderId}`, `affiliate_payout/{uid}`. Rules were extended: re-publish `firestore.rules`.

- 2026-12-05 (v0): Applied the supplied update-5 and update-6 ZIP contents in order without replacing package/config files. Added Cloudinary unsigned-upload settings and affiliate signup, referral tracking, checkout discounts, dashboards, leaderboard, payout controls, and Firestore rules. `pnpm run typecheck`, `git diff --check`, and `pnpm run build` passed. Cloudinary live upload and Firebase/provider production flows remain unverified.

## Update 7 (Dec 5)
- Referral codes from invite links are prefilled and become locked after validation; typed codes lock after acceptance.
- Shared form validation covers phone, email, names, addresses, postcode, bank account, and SWIFT/IBAN details.
- Paid customers can submit reviews for owner approval in Control Center → Reviews.
- Affiliate-only marketing banners can be scheduled to end after a chosen number of hours.
- Affiliate payout details use free-text fields; leaderboard entries can be added manually; each affiliate can receive a custom commission rate.
- Product pages and cards support sale pricing; the Control Center includes an in-browser plain-background remover.
- Currency can follow the visitor’s country by IP, while retaining manual choice.

- 2026-12-05 (v0): Applied update 7 files from the supplied archive while preserving files not included in the ZIP. `pnpm run typecheck`, `pnpm run build`, `git diff --check`, and browser verification of add-to-bag plus invalid-phone rejection passed. `pnpm run lint` reports 24 errors and 2 warnings across the project, largely existing React hook/purity patterns; production Firebase/payment flows were not exercised. Production deployment is managed by the Vercel project from `main`.

## Analytics (January 2027)
- People, AI tools and bots are counted separately (`src/lib/analytics/device.ts`). Crawlers are recorded by `src/proxy.ts`.
- "Reset analytics" deletes all records. It needs the updated `firestore.rules` published in the Firebase console.
- The owner can stop counting their own device with the tick box on the Analytics page.
