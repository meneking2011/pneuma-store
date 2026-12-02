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

## Session 5: Google sign-in, service account, and hosting

**Google sign-in:** the shopper and Control Center UI already include Google sign-in. In Firebase Console → Authentication → Sign-in method, enable Google; under Authentication → Settings → Authorized domains, add `pneuma-store-delta.vercel.app` and any custom domain.

**Service account:** in Firebase Console → Project settings → Service accounts, generate a private key. If a key has ever been pasted into chat or committed, revoke it and generate a fresh one. Add the replacement as `FIREBASE_SERVICE_ACCOUNT` in Vercel → Settings → Environment Variables, mark it Sensitive, and enable it for the required environments. Redeploy. Never put the JSON in GitHub or paste it in chat.

**Hosting:** the full Next.js app uses server routes and dynamic rendering, so Firebase Hosting on the free tier cannot run it directly. `pneuma-store.web.app` currently redirects visitors to the Vercel app. Stripe and Paystack webhook URLs must point directly to the Vercel domain.

**Storage:** upload UI, Firebase Storage client code, and `storage.rules` are in the repository. Activating a Firebase Storage bucket requires Blaze billing; do not enable it without the owner approving that plan change.
