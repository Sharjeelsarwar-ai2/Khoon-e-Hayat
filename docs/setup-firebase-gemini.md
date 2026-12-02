# Setup — Gemini key + Firebase/Firestore (build day)

The two things only Sharjeel can create. No billing on either step; both
free tier. About 15 minutes. Nothing here needs Hasnain or the repo to
exist first.

## 1. Gemini API key (Google AI Studio)

1. Open https://aistudio.google.com → **Get API key** → **Create API key**.
2. Copy the key into `.env` (copy `.env.example` to `.env` first) as
   `VITE_GEMINI_API_KEY=...`
3. The key is a client key by design (`VITE_` prefix, baked into the bundle
   at build time — see `src/services/gemini.ts`). Never put a secret/server
   key here, and never commit `.env` (it is gitignored).

## 2. Firebase project + Firestore

1. Open https://console.firebase.google.com → **Add project** → name it
   `khoon-e-hayat` → **no Google Analytics** (keeps setup short) → Create.
2. **Build → Firestore Database → Create database** → location: pick the
   nearest (e.g. `asia-south1`) → start in **test mode** for the demo
   (rules are open for 30 days; this is demo data only, no real people).
3. **Project settings (gear) → Your apps → Web app (`</>`)** → register
   app nickname `khoon-e-hayat-web` → copy the `firebaseConfig` values
   into `.env`:
   - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`,
     `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`,
     `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
4. The app reads Firestore only when `VITE_FIREBASE_API_KEY` and
   `VITE_FIREBASE_PROJECT_ID` are both set (`src/services/firestore.ts`
   returns `null` otherwise and the app falls back to the local seeded
   registry — so the demo still runs without this step, it just scores
   lower on Shippability).

## 3. Populate the donor registry

Once Firestore exists, the `donors` collection is populated from the seed
file — live seed is still the 12-donor `src/data/donors.seed.json`; the
200-donor `src/data/donors.seed.200.draft.json` swaps in with one rename
when wiring starts (original 12 untouched at the top, all 8 groups,
15 flagged for Verifier rejections).

## 4. Verify (2 minutes)

```bash
npm run dev        # http://localhost:5173 — submit a test request
npm run validate   # 10/10 validation cases, no keys needed
npm run build      # must stay clean before any push
```

Report back: does the test request show matches, and does the Firestore
console show the `donors` collection? Those two answers unblock wiring.
