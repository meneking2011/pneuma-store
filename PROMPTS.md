# Prompts and checklists

## A. Moving the project to your other Vercel account

The code lives in GitHub, so nothing is lost. You only need to point the new Vercel account at the same repo and re-enter the settings.

**Easiest way (recommended): import fresh into the new account**
1. Sign in to the new Vercel account. Make sure it has GitHub connected (Account Settings → Authentication / Git Integrations) and that the GitHub app is allowed to see `meneking2011/pneuma-store` (GitHub → Settings → Applications → Vercel → Configure → repository access).
2. Vercel dashboard → **Add New… → Project** → pick `pneuma-store` → Framework Preset should say **Next.js** → add the environment variables from `MASTER.md` section 6 → **Deploy**.
3. If you had a custom domain on the old project, remove it there, then add it to the new project (Settings → Domains) and update DNS if Vercel asks.
4. Once the new deployment works, delete or pause the old project so it does not build twice.

**Alternative: transfer the project**
Old project → Settings → Transfer Project → choose the destination account/team. Vercel may not offer this between every kind of account; if it is missing or greyed out, use the fresh import above. Environment variables marked sensitive do not always come across, so re-check them.

**Prompt to paste into Vercel's AI assistant / any agent with Vercel access**
```
I am moving the GitHub repo meneking2011/pneuma-store (Next.js 16, App Router) from one Vercel account to another.
Please: (1) create a new project from that repo in this account with the Next.js preset, default build settings, Node 20 or newer;
(2) add these environment variables if I give you values: NEXT_PUBLIC_STORE_CURRENCY, NEXT_PUBLIC_FREE_DELIVERY_OVER, NEXT_PUBLIC_DELIVERY_FEE, NEXT_PUBLIC_CHECKOUT_ENDPOINT, and the NEXT_PUBLIC_FIREBASE_* values;
(3) trigger a production deployment from main and read the build log;
(4) if the build fails, quote the exact error lines and which file they point to, but do not change code;
(5) tell me the live URL when it is ready. Never print secret values.
```

## B. Prompt to give Grok (or any agent) to continue the build

Yes, Grok can build this, as long as it reads `MASTER.md` first. Attach `MASTER.md` (and the repo zip if it cannot read GitHub) and paste:

```
You are taking over the build of "Pneuma Store", a global, immersive 3D-feeling dropshipping store.

FIRST: read MASTER.md completely. It is the single source of truth: vision, hard requirements, file map, data model, status, and the ordered to-do list (section 9). The repo is github.com/meneking2011/pneuma-store (branch main). If you cannot read it, ask me to attach the zip.

Rules you must follow:
- Do not change the design direction, copy, colours, or the "global store, no country/currency wording" rule.
- Never put API keys in code or GitHub. Never add raw card-number fields; card entry is on the provider's hosted page.
- Free tools only. Keep reduced-motion and no-WebGL fallbacks.
- Do not claim anything builds or works until you have seen a real build log or run it.
- Work in small steps. After each step, update the Status and Change log sections of MASTER.md and give me the full updated MASTER.md to copy-paste.

Your first task: make the project build cleanly (MASTER.md section 9, step 1). Run install and build, fix every error without changing the visual design, then tell me exactly what you changed. Stop after that and wait for my go-ahead before starting Firebase, payments or Admin.
```

**Tips:** if Grok cannot push to GitHub either, ask it to return changed files in full, and upload them to the repo by hand (Add file → Upload files). Make sure `public/media` (about 10 MB of videos) is uploaded too.
