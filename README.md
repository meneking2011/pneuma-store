# Pneuma Store

Cinematic, mobile-first commerce for sleep, back and neck recovery, with a Nigeria-focused solar and home-resilience collection.

## Stack
- Next.js 16, React, TypeScript
- Tailwind CSS 4
- Firebase: Firestore, Authentication, Storage, Hosting
- React Three Fiber / Three.js, GSAP, Lenis (dependencies ready for progressive hero and product experiences)

Firebase Hosting is the target. Do not deploy this project to Vercel Hosting.

## Local setup
1. Use Node.js 20.9+ (Node.js 22 LTS recommended).
2. Copy .env.example to .env.local.
3. Create a Firebase project and register a Firebase Web App.
4. Fill the NEXT_PUBLIC_FIREBASE_* values from that Web App configuration.
5. Run npm install, then npm run dev.

The visual shell works without Firebase credentials. The catalogue subscription returns an empty list when Firebase is not configured; it never inserts sample products.

## Security
Never commit .env.local, service-account files, supplier API keys, Paystack secrets, or Stripe secrets. Supplier credentials belong in Firestore and must only be accessed through trusted server-side code / Firebase Functions. Firestore and Storage rules are default-deny placeholders until role-aware rules are implemented and tested.
