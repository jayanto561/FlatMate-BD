# Firebase Integration Audit — FlatMate BD

**Audit Date:** 2026-12-09  
**Firebase Project ID:** `flatmate-bd`  
**Functions Region:** `asia-southeast1`

---

## 1. Existing Firebase Configuration

| Component | Status | Details |
|---|---|---|
| **Project Identity** | ✅ Consistent | All three apps (`client/.env`, `owner/.env`, `admin/.env`) point to `VITE_FIREBASE_PROJECT_ID=flatmate-bd`. |
| **Root Config (`firebase.json`)** | ✅ Configured | Configures `firestore` (`firestore.rules`, `firestore.indexes.json`), `storage` (`storage.rules`), `functions` (`functions/`, Node 24, `predeploy` build), and local emulators (`auth:9099`, `functions:5001`, `firestore:8080`, `storage:9199`). |
| **Project Alias (`.firebaserc`)** | ✅ Fixed | Was missing; added `.firebaserc` with `"default": "flatmate-bd"` so Firebase CLI targets the existing project without creating a new one. |
| **App Initialization (`boot.ts`)** | ✅ Consistent | `client/src/boot.ts`, `owner/src/boot.ts`, and `admin/src/boot.ts` all call `initFirebase(getConfig())`, optionally `connectEmulators()` when `VITE_USE_EMULATORS === 'true'`, and `initAppCheck(VITE_RECAPTCHA_SITE_KEY)`. |
| **Firebase Auth** | ✅ Connected | Google Sign-In (`client`, `owner`) + Email/Password with `admin` custom claim (`admin`). |
| **Cloud Firestore** | ✅ Connected | Real-time `onSnapshot` streams and transactions across `shared/` stores and `functions/`. |
| **Firebase Storage** | ✅ Configured | `VITE_FIREBASE_STORAGE_BUCKET` is configured in all 3 `.env` files; `storage.rules` secures listing photos and private ID verification uploads. |
| **Cloud Messaging (FCM)** | ✅ Wired (optional) | `client/public/firebase-messaging-sw.js`, `shared/src/push/push.ts`, and `functions/src/notifications/push.ts` are implemented; requires `VITE_FIREBASE_VAPID_KEY` to enable the browser push button. |
| **App Check** | ✅ Wired (optional) | `shared/src/appcheck.ts` initializes reCAPTCHA v3 when `VITE_RECAPTCHA_SITE_KEY` is set; Cloud Functions enforce it when `ENFORCE_APP_CHECK=true`. |
| **Cloud Functions (`functions/`)** | ✅ Ready | 7 HTTPS callables (`ai`, `seatDecision`, `submitReport`, `sendMessage`, `requestSeat`, `startConversation`, `submitIdentity`) and 2 Firestore triggers (`notifyOnMessage`, `notifyOnSeatRequest`). |

---

## 2. Problems Discovered & Fixes Applied

1. **Missing `.firebaserc` at repository root**
   - **Impact:** Firebase CLI commands (`firebase deploy`, `firebase emulators:exec`) had no default project binding.
   - **Fix:** Added [`.firebaserc`](../.firebaserc) pointing `"default"` to `"flatmate-bd"`.

2. **Missing Firestore composite index for `seatRequests`**
   - **Impact:** `placeSeatRequest` in [`functions/src/messaging/callables.ts`](../functions/src/messaging/callables.ts#L109-L115) queries `seatRequests` with 3 equality filters (`listingId == ...`, `requesterUid == ...`, `status == 'pending'`). Without a composite index, Firestore throws `FAILED_PRECONDITION` in production.
   - **Fix:** Added the composite index `(listingId ASC, requesterUid ASC, status ASC)` on `seatRequests` in [`firestore.indexes.json`](../firestore.indexes.json).

3. **Optional feature environment variables not yet populated in local `.env` files**
   - **Impact:** Core Firebase auth/Firestore/Storage variables are present in `client/.env`, `owner/.env`, and `admin/.env`, while newly merged optional keys (`VITE_GOOGLE_MAPS_API_KEY`, `VITE_GOOGLE_MAP_ID`, `VITE_RECAPTCHA_SITE_KEY`, `VITE_FIREBASE_VAPID_KEY`, `VITE_USE_EMULATORS`) are absent locally. Core apps still boot, but Maps, App Check, and Web Push stay inactive until configured.

4. **Cloud Functions secret & App Check flag**
   - **Impact:** The `ai` callable requires the Firebase Functions secret `ANTHROPIC_API_KEY` (`firebase functions:secrets:set ANTHROPIC_API_KEY`).

---

## 3. Files Modified

| File | Change |
|---|---|
| [`.firebaserc`](../.firebaserc) | Created default project mapping to `flatmate-bd`. |
| [`firestore.indexes.json`](../firestore.indexes.json) | Added composite index on `seatRequests` (`listingId`, `requesterUid`, `status`). |
| [`docs/FIREBASE_INTEGRATION_AUDIT.md`](FIREBASE_INTEGRATION_AUDIT.md) | Created this audit report. |

*(No `.env` files or secret credentials were modified or committed.)*

---

## 4. Environment Variables Required (Frontend & Vercel)

All three Vercel projects (`client/`, `owner/`, `admin/`) require:

| Variable | Required? | Portals | Purpose |
|---|---|---|---|
| `VITE_FIREBASE_API_KEY` | **Required** | Client, Owner, Admin | Firebase Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | **Required** | Client, Owner, Admin | Hostname only (no `https://`) |
| `VITE_FIREBASE_PROJECT_ID` | **Required** | Client, Owner, Admin | Must be `flatmate-bd` across all portals |
| `VITE_FIREBASE_APP_ID` | **Required** | Client, Owner, Admin | Firebase Web App ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Recommended | Client, Owner, Admin | Required for listing photo & ID uploads |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Recommended | Client, Owner, Admin | Required for FCM sender |
| `VITE_GOOGLE_MAPS_API_KEY` | Optional | Client, Owner, Admin | Maps JS & Geocoding API (HTTP-referrer restricted) |
| `VITE_GOOGLE_MAP_ID` | Optional | Client, Owner, Admin | Advanced markers Map ID (defaults to `DEMO_MAP_ID`) |
| `VITE_RECAPTCHA_SITE_KEY` | Optional | Client, Owner, Admin | Enables Firebase App Check (reCAPTCHA v3) |
| `VITE_FIREBASE_VAPID_KEY` | Optional | Client | Enables Web Push notifications button |
| `VITE_USE_EMULATORS` | Local only | Client, Owner, Admin | Keep `false` or unset in Vercel |

### Cloud Functions Secrets / Env
- `ANTHROPIC_API_KEY`: Set via `firebase functions:secrets:set ANTHROPIC_API_KEY`.
- `ENFORCE_APP_CHECK`: Set to `true` in `functions/.env` only after `VITE_RECAPTCHA_SITE_KEY` is configured on all frontends.

---

## 5. Security Review (`firestore.rules` & `storage.rules`)

- **Admin Authorization:** Verified server-side via `request.auth.token.admin == true && !suspendedIn('admin_users')` in `firestore.rules`, `request.auth.token.admin == true` in `storage.rules`, and `request.auth.token.admin === true` in `functions/src/index.ts`. Does **not** trust client-side role fields.
- **User Privacy & Account Protection:**
  - `client_users`, `owner_users`, `admin_users`: Users can only read/create/update their own document; `status` and `role` cannot be self-elevated.
  - `matching_profiles/{uid}`: Readable/writable only by `own(uid)`.
  - `identityVerifications/{uid}`: Readable only by `own(uid)` or `admin()`; written only by `submitIdentity` callable and `admin()`.
  - `conversations` & `messages`: Readable only by thread `participants`; written only by `startConversation` / `sendMessage` callables (which enforce blocks and rate limits).
  - `seatRequests`: Readable by `requesterUid` or `ownerUid`; created only by `requestSeat` callable; owner decisions run in `seatDecision` callable transaction.
  - `rateLimits` & `aiUsage`: Closed to all client reads/writes by default.
- **Listing Access:** Public reads allowed only when `status == 'approved'` (plus author and admin). Edits by owners/students reset `status` to `'pending'`.
- **Storage Permissions:**
  - `listings/{uid}/{listingId}/{uuid}.jpg`: Public read, owner-only write (`image/jpeg`, `< 3 MB`, UUID filename).
  - `idVerifications/{uid}/{file}`: Private — owner create-only (`image/jpeg` or `image/png`, `< 5 MB`), admin-only read/delete.

---

## 6. Safe Migration & Deployment Instructions (Manual Approval Required)

1. **Authenticate Firebase CLI (if not signed in):**
   ```bash
   firebase login
   firebase use flatmate-bd
   ```
2. **Legacy listing migration (non-destructive dry-run first):**
   ```bash
   node tools/migrate-legacy-listings.mjs --project flatmate-bd
   # Only after inspecting dry-run output:
   node tools/migrate-legacy-listings.mjs --project flatmate-bd --apply
   ```
3. **Set Functions secret (for AI features):**
   ```bash
   firebase functions:secrets:set ANTHROPIC_API_KEY
   ```
4. **Deploy Firestore rules, indexes, Storage rules, and Cloud Functions (Blaze plan required for Storage/Functions):**
   ```bash
   npm --prefix functions ci
   npm --prefix functions run build
   firebase deploy --only firestore:rules,firestore:indexes,storage,functions
   ```
5. **Vercel Deployment:**
   - Ensure all required `VITE_FIREBASE_*` (and optional Maps/VAPID/reCAPTCHA) variables are set in each Vercel project (`client`, `owner`, `admin`).
   - Add all deployed Vercel domains to **Firebase Console → Authentication → Settings → Authorized domains**.

---

## 7. Testing Results

| Check | Command | Result | Notes |
|---|---|---|---|
| **Root Unit Tests** | `npm run test:matching` | ✅ **67 / 67 passed** | Covers `matching`, `properties`, `geo`, `geoCover`, `geohash`, `i18n`, `messaging`, `migration`, `photoHash`. |
| **Functions Typecheck, Tests & Format** | `npm --prefix functions run check` | ✅ **32 / 32 passed** | Typecheck, 32 unit tests, and Prettier format check all passed. |
| **Functions Build** | `npm --prefix functions run build` | ✅ **Passed** | Compiled cleanly to `functions/lib/`. |
| **Frontend Typecheck** | `npm run typecheck` | ✅ **Passed** | Zero TypeScript errors across `shared`, `client`, `owner`, `admin`. |
| **Lint & Vite Build (`oxlint` / `rolldown`)** | `npm run lint` / `npm run build` | ⚠️ **Blocked by sandbox** | Native `.node` binaries (`@oxlint/binding-darwin-arm64`, `@rolldown/binding-darwin-arm64`) were disallowed by macOS system policy inside the sandbox (`library load disallowed by system policy`). Run `npm run deploy:check` in your local terminal. |
| **Firestore Rules Emulator Tests** | `npm --prefix tools run test:rules` | ⚠️ **Blocked by sandbox** | `firebase-tools` tried to open `~/.config/configstore/firebase-tools.json` outside the workspace (`EPERM`). Run `npm --prefix tools run test:rules` in your local terminal. |
