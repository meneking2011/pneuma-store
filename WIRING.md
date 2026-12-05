# Wiring Firebase to the site (hand this to Vercel's AI, or follow it yourself)

Everything that needs Firebase is already written in the code. It switches on when the environment variables below exist. **No code changes are needed.**

## A. Firebase console (you, 10 minutes)
1. **Authentication → Sign-in method:** enable **Email/Password** and **Google**. **Settings → Authorized domains:** add your Vercel domain (and your `.web.app` one if used).
2. **Authentication → Users → Add user:** email `pneumoratech@gmail.com` and your chosen password. Copy that user's **User UID**. (The password is typed only here. It is not in the code.)
3. **Firestore Database:** create it (production mode). Add collection **`admins`**, document ID = that **User UID**, any field (`role` = `owner`).
4. **Firestore → Rules:** paste the contents of `firestore.rules` and Publish. **Storage:** click Get started, then **Rules:** paste `storage.rules` and Publish.
5. **Project settings → General → Your apps → Web app:** copy the six config values.
6. **Project settings → Service accounts → Generate new private key:** keep the downloaded JSON for step B (never put it in GitHub).

## B. Vercel environment variables
| Name | Value |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`, `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID` | from step A5 |
| `FIREBASE_SERVICE_ACCOUNT` | the whole JSON from step A6 (paste as is). Mark as **Sensitive**. |
| `NEXT_PUBLIC_SITE_URL` | your live address, no trailing slash (optional) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `PAYSTACK_SECRET_KEY` | optional: or type them into Control Center → Payments instead |

Then **redeploy**.

## C. Payments
- **Stripe:** Dashboard → Developers → Webhooks → Add endpoint `https://YOUR-SITE/api/webhooks/stripe`, events `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Copy the signing secret (`whsec_…`). Start with **test keys** (`sk_test_…`) and card `4242 4242 4242 4242`.
- **Paystack:** Settings → API Keys & Webhooks → webhook URL `https://YOUR-SITE/api/webhooks/paystack`.
- Control Center → Payments: switch methods on, enter keys, **Save now**, then **Publish**.

## D. First test
1. Open `/control-center`, sign in (or Google with `pneumoratech@gmail.com`).
2. Edit a product, upload an image, press **Publish**. Open the store and confirm it changed.
3. As a shopper: add to bag → Checkout → sign in or guest → pay with Stripe test card → the order appears in Control Center → Orders as **paid**, and (if signed in) in `/account/orders`.

## Prompt to paste into Vercel's AI assistant
```
My Next.js 16 project (GitHub meneking2011/pneuma-store) reads its Firebase settings from environment variables and needs no code changes.
Please add these Production, Preview and Development environment variables to this project (ask me for each value, never print them back):
NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID, NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET, NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID, NEXT_PUBLIC_FIREBASE_APP_ID, and FIREBASE_SERVICE_ACCOUNT (mark this one Sensitive).
Then redeploy production and report whether the build passed. If it failed, show the exact error and file, and do not edit code.
```


## Added in session 4

- Also set `RESEND_API_KEY` and `EMAIL_FROM` (Resend, free) for order emails.
- The ready-to-paste prompt for Vercel's AI / V0 is now `V0-FIREBASE-PROMPT.md` (every Firebase touchpoint listed).
- Free delivery is set in Control Center → Settings (nothing is free by default).

## Session 5: service account, Google sign-in, caching, hosting

**Service account (makes checkout, order lookup, emails, webhooks work):**
1. Firebase console → gear icon → Project settings → Service accounts → Generate new private key → a .json file downloads.
2. Vercel → project → Settings → Environment Variables → add `FIREBASE_SERVICE_ACCOUNT`. Paste the ENTIRE contents of the .json file (or its base64). Mark it Sensitive. All environments.
3. Redeploy. "Firebase is not connected" disappears once this is set. Never commit the .json file.

**Google sign-in says it is not enabled even though it is:** the usual cause is a missing authorized domain. Firebase → Authentication → Settings → Authorized domains → Add domain: `pneuma-store-delta.vercel.app` (and any custom domain). The site now shows the exact fix in the error message.

**Caching:** `vercel.json` sets browser cache headers for `/media`, `/brand` and icons. Next.js already caches built JS/CSS (`/_next/static`) for a year.

**Hosting without a card:** see the chat answer; Vercel stays the primary host. `pneuma-store.web.app` only redirects to it.

## Free uploads for product images/videos (fixes `storage/unknown`)
Firebase Storage now needs the paid Blaze plan, so on a free project uploads fail with `storage/unknown`. Use Cloudinary (free, no card):
1. Sign up at cloudinary.com → copy your **Cloud name** from the dashboard.
2. Settings → Upload → **Add upload preset** → Signing mode **Unsigned** → Save, copy its name.
3. In Vercel → Project → Settings → Environment Variables add `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` and `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`, then Redeploy.
You can always paste an image/video link instead of uploading.

## Card payments through Paystack
Control Center → Payments → "Card payments & Paystack currency". Prices stay in USD; Paystack is charged in the currency you pick (NGN for a Nigerian account) using live rates.

## Separate Control Center login
The Control Center signs in with its own session (a second Firebase app), so shop sign-ins and Control Center sign-ins no longer affect each other.
