# FlatMate BD — Complete Codebase Deep Audit & Developer Learning Guide

Welcome to the developer learning guide for **FlatMate BD**. This guide explains every part of your project in plain, practical language—what each technology does, why it is here, how every feature works end-to-end, and how to read, debug, and maintain it yourself.

---

## 1. Project Overview

**FlatMate BD** is a student and shared-living accommodation platform tailored for Bangladesh (Dhaka and nearby university areas, BDT `৳` currency, English & Bangla UI).

Instead of one monolithic app, it is built as **three separate React web portals** sharing one common library and one Firebase backend:

1. **Client Portal (`client/`)** — Where students and room seekers browse approved rooms/apartments, filter by budget/location/university, save private lifestyle preferences, view **For You** compatibility scores, message posters, request seats, upload ID for verification, and receive notifications.
2. **Owner Portal (`owner/`)** — Where hostel/property owners manage multiple buildings (`owner_properties`), publish rooms or whole apartments with photos and map pins (`listings`), respond to seat requests (`seatRequests`), and chat with applicants (`conversations`).
3. **Admin Portal (`admin/`)** — Where administrators (authorized by a server-side Firebase custom claim `admin === true`) moderate pending listings, run optional AI scam checks, review reports and ID verifications, manage universities, and manage users across all three panels.

---

## 2. Complete Technology Stack (What, Why, Where & Essentiality)

| Technology | What It Does | Why Used Here | Where Implemented | If Removed | Essential? |
|---|---|---|---|---|---|
| **TypeScript (`~7.0.2`)** | Adds static types to JavaScript | Prevents mismatched listing/profile fields across 4 packages | All `.ts`/`.tsx` files + `tsconfig.json` | No compile-time safety; runtime bugs | **Essential** |
| **React (`^19.3.1`)** | Component-based UI library (`useState`, `useEffect`, `useContext`) | Renders interactive forms, feeds, maps, and real-time updates | `client/`, `owner/`, `admin/`, `shared/` | No UI renders | **Essential** |
| **Vite (`^8.4.0`)** | Fast dev server & production bundler | Serves 3 apps on ports `5173`/`5174`/`5175` and resolves `@shared` alias | `*/vite.config.ts` | Cannot run or bundle apps | **Essential** |
| **React Router DOM (`^7.18.7`)** | Client-side URL routing without page reloads | Powers `/`, `/login`, `/matches`, `/profile`, `/post`, `/rooms/:id`, `/messages`, `/notifications` | `client/src/App.tsx`, `GoogleLoginPage.tsx`, `MessagesPage.tsx` | Client multi-page navigation breaks | **Essential** (Client) |
| **Tailwind CSS (`^4.3.5`) + Custom CSS** | Utility CSS framework + hand-written CSS classes | Base reset + custom responsive layout & theme styles | `*/src/index.css`, `shared/src/*.css` | UI loses all layout and styling | **Essential** |
| **i18next / react-i18next** | Internationalization (translation) library | Switches Client UI between English (`en`) and Bangla (`bn`) | `client/src/i18n/*`, `LanguageSwitcher.tsx`, `shared/src/matchingLabels.ts` | Client falls back to single language or raw keys | Optional (Client) |
| **Firebase Auth (`firebase ^11.6.0`)** | User identity & login (Google OAuth + Email/Password + Custom Claims) | Authenticates clients/owners via Google and admins via Email/Password + `admin: true` claim | `shared/src/auth.ts`, `AuthContext.tsx`, `AdminLoginPage.tsx`, `admin/src/App.tsx` | No login, no user identity, rules block writes | **Essential** |
| **Cloud Firestore** | NoSQL real-time document database | Stores users, listings, profiles, properties, conversations, seat requests, reports, notifications | `shared/src/db.ts`, `*-store.ts`, `firestore.rules`, `firestore.indexes.json` | No database; entire platform stops | **Essential** |
| **Firebase Cloud Functions (`^7.4.0`)** | Serverless Node.js 24 backend (`asia-southeast1`) | Enforces rate limits, runs atomic seat transactions, keeps Anthropic API key secret, sends FCM push | `functions/src/index.ts` and submodules | Messaging, seat requests, reports, ID submit, AI & push fail | **Essential** |
| **Firebase Storage** | Cloud object/file storage | Stores listing photos (`listings/...`) and private ID photos (`idVerifications/...`) | `shared/src/media/storage.ts`, `moderation-store.ts`, `storage.rules` | Photo uploads & ID verification fail | **Essential** (for media/ID) |
| **Firebase Cloud Messaging (FCM)** | Web push notifications | Delivers background browser notifications for new messages & seat decisions | `shared/src/push/push.ts`, `client/public/firebase-messaging-sw.js`, `functions/src/notifications/push.ts` | Browser push stops (in-app notifications still work) | Optional |
| **Firebase App Check** | Verifies requests come from your real app (reCAPTCHA v3) | Protects Cloud Functions from automated abuse when `ENFORCE_APP_CHECK=true` | `shared/src/appcheck.ts`, `*/src/boot.ts` | App Check tokens not sent | Optional |
| **Google Maps JS API** | Interactive maps & pin selection | Lets owners pin properties/listings and clients see nearby universities | `shared/src/maps/*`, `ListingNearby.tsx` | Map UI shows fallback message; distance math still works | Optional |
| **Anthropic API (Claude)** | LLM API called server-side from Cloud Functions | Parses plain-text preferences, drafts descriptions, explains matches, flags scam signals | `functions/src/ai/anthropic.ts`, `shared/src/ai/client.ts` | AI helper buttons fail; core matching/CRUD unaffected | Optional |
| **Oxlint, Prettier, TypeScript** | Linting, code formatting, type checking | Keeps code clean across 5 packages (`npm run check`) | `package.json`, `*/.oxlintrc.json`, `*/.prettierrc.json` | Dev-time quality checks only | Dev-only |
| **Node Test Runner + Playwright** | Unit tests, Firestore rules tests, E2E browser tests | Verifies matching math, rules, functions, and end-to-end flows | `tests/`, `functions/test/`, `tools/rules.test.mjs`, `client/e2e/` | Automated testing stops | Dev-only |
| **Vercel** | Static frontend hosting | Hosts `client`, `owner`, `admin` as 3 separate SPA projects | `client/vercel.json`, `owner/vercel.json`, `admin/vercel.json` | Need another static host | Deployment |

---

## 3. Project Architecture & Dependency Graph

```
                  ┌──────────────────────────────────┐
                  │         shared/ (@shared)        │
                  │  Firebase init, Auth, Matching,  │
                  │  Geo/Maps, Media, Messaging,     │
                  │  Moderation, Notifications, AI   │
                  └────────┬────────┬────────┬───────┘
                           │        │        │
            ┌──────────────┘        │        └──────────────┐
            ▼                       ▼                       ▼
     ┌─────────────┐         ┌─────────────┐         ┌─────────────┐
     │   client/   │         │   owner/    │         │   admin/    │
     │  Port 5173  │         │  Port 5174  │         │  Port 5175  │
     └──────┬──────┘         └──────┬──────┘         └──────┬──────┘
            │                       │                       │
            └───────────────────────┼───────────────────────┘
                                    ▼
             ┌──────────────────────────────────────────────┐
             │        Firebase Backend (flatmate-bd)        │
             │  • Auth (Google, Email/Pass, Admin Claim)    │
             │  • Firestore (19+ collections + rules)       │
             │  • Storage (listing & ID photos + rules)     │
             │  • Cloud Functions (asia-southeast1, Node 24)│
             │  • FCM (Web Push) & App Check                │
             └──────────────────────┬───────────────────────┘
                                    │
                                    ▼ (Server-side only)
                          ┌───────────────────┐
                          │   Anthropic API   │
                          │ (ANTHROPIC_API_KEY│
                          │   secret)         │
                          └───────────────────┘
```

### Why `@shared` Exists
Every portal (`client`, `owner`, `admin`) uses a Vite + TypeScript alias `@shared` pointing to `../shared/src`. That way, matching rules, Firestore field names, and UI components (like `ListingPublisher`, `Inbox`, `NotificationsPanel`) never drift out of sync between portals.

---

## 4. Folder & File Explanations

### Root Files
- `package.json`: Root task runner (`dev:client`, `dev:owner`, `dev:admin`, `build`, `check`, `test:matching`, `deploy:check`).
- `firebase.json`: Binds `firestore.rules`, `firestore.indexes.json`, `storage.rules`, `functions/`, and emulator ports (`auth:9099`, `functions:5001`, `firestore:8080`, `storage:9199`).
- `.firebaserc`: Sets default Firebase CLI project to `flatmate-bd`.
- `firestore.rules` & `firestore.indexes.json` & `storage.rules`: Server-enforced database & storage security rules and composite indexes.
- `.gitignore`: Protects `.env`, `.env.local`, `.env.*`, `service-account*.json`, `*firebase-adminsdk*.json`, `node_modules/`, `dist/`.

### `shared/src/` (Core Library)
- `firebase.ts`, `auth.ts`, `db.ts`: Singleton Firebase initialization (`initFirebase`), Google & Email/Password login (`signInWithGoogle`, `signInWithEmail`, `signOutUser`, `onAuth`), and user panel collection helpers (`USER_PANEL_COLLECTIONS`: `client_users`, `owner_users`, `admin_users`).
- `matching.ts`, `matching-store.ts`, `matchingLabels.ts`, `MatchingForms.tsx`: Deterministic matching engine (`matchListing`, `rankListings`), Firestore watchers (`watchMatchProfile`, `watchMatchListings`), and shared forms (`MatchingProfile`, `ListingPublisher`, `MatchingReview`).
- `properties.ts`, `property-store.ts`: Owner multi-property model and CRUD (`watchOwnerProperties`, `saveOwnerProperty`).
- `geo/` (`distance.ts`, `geohash.ts`, `geoCover.ts`, `universities.ts`, `universityStore.ts`, `listingQueries.ts`, `studentRecommend.ts`): Distance math, geohash bounding cells, university seed + Firestore store, and commute scoring.
- `maps/` (`loadGoogleMaps.ts`, `LocationPicker.tsx`, `NearbyMap.tsx`, `useLiveLocation.ts`): Lazy Google Maps loader, interactive map pin picker, nearby map, and browser GPS hook.
- `media/` (`imageUpload.ts`, `photoHash.ts`, `storage.ts`, `PhotoUploader.tsx`): Client-side JPEG resizing, metadata stripping, 64-bit dHash perceptual duplicate detection, and Firebase Storage upload/delete.
- `messaging/` (`messaging-core.ts`, `messaging-store.ts`, `Inbox.tsx`, `SeatRequests.tsx`, `labels.ts`): Deterministic conversation IDs (`{listingId}__{requesterUid}`), chat inbox, and seat request UI.
- `moderation/` (`moderation-core.ts`, `moderation-store.ts`, `BlockButton.tsx`, `ReportListing.tsx`, `IdentityVerification.tsx`, `VerifiedBadge.tsx`): Reporting, blocking, ID upload & verification badge.
- `notifications/` (`store.ts`, `NotificationsPanel.tsx`) & `push/push.ts`: Real-time notification listener and FCM Web Push registration.
- `ai/client.ts`: Thin `httpsCallable` wrapper for the `ai` Cloud Function.
- `appcheck.ts`, `emulators.ts`, `PanelAccount.tsx`, `dev/EmailTestLogin.tsx`: App Check, local emulator connector, sidebar account widget, and emulator-only test login.

### `functions/src/` (Serverless Backend)
- `index.ts`: Exports 7 HTTPS callables (`ai`, `seatDecision`, `submitReport`, `sendMessage`, `startConversation`, `requestSeat`, `submitIdentity`) and 2 Firestore triggers (`notifyOnMessage`, `notifyOnSeatRequest`).
- `ai/` (`anthropic.ts`, `guard.ts`, `prompts.ts`, `quota.ts`, `tasks.ts`, `validate.ts`): Prompt isolation, input caps, daily UTC quota (`aiUsage`), Anthropic HTTP call, and output clamping.
- `messaging/` (`callables.ts`, `logic.ts`) & `seats/logic.ts`: Server-side validation, block checks, daily rate limits (`rateLimits`), and atomic seat count transactions.
- `moderation/` (`callables.ts`, `logic.ts`): Report creation and identity verification submission with daily rate limits.
- `notifications/` (`logic.ts`, `push.ts`, `triggers.ts`, `write.ts`): Writes in-app notifications, sends FCM multicast push, and cleans up dead tokens.

### `client/src/`, `owner/src/`, `admin/src/`
- **Client (`client/src/`):** `main.tsx` (boots Firebase + i18n + `AuthProvider`), `App.tsx` (routes & feed), `features/account/` (`AuthContext.tsx`, `GoogleLoginPage.tsx`, `UserMenu.tsx`), `features/listings/data.ts` (`filterListings`), `features/location/ListingNearby.tsx`, `features/messaging/` (`ContactPoster.tsx`, `MessagesPage.tsx`, `NotificationsPage.tsx`, `PushToggle.tsx`), `features/i18n/LanguageSwitcher.tsx`, `i18n/` (`en.json`, `bn.json`, `index.ts`), `public/firebase-messaging-sw.js`.
- **Owner (`owner/src/`):** `boot.ts`, `App.tsx` (tabs: `Overview`, `Property details`, `Services` [local demo], `Requests` [`OwnerSeatRequests`], `Messages` [`Inbox`], `Notifications` [`NotificationsPanel`]), `features/PropertyWorkspace.tsx`.
- **Admin (`admin/src/`):** `boot.ts`, `App.tsx` (custom-claim gate + 5 live views: `Live listings`, `Listing history`, `Moderation`, `Universities`, `Users`), `features/AdminLoginPage.tsx`, `features/UsersView.tsx`, `features/ModerationView.tsx`, `features/UniversitiesView.tsx`.

### Legacy / Unused (Dead) Code Found
1. [`client/src/features/account/ClientLogin.tsx`](file:///Users/jayanto/Desktop/FlatMate-BD/client/src/features/account/ClientLogin.tsx) — Old 4-step demo onboarding form; **not imported anywhere**.
2. [`client/src/features/modules.ts`](file:///Users/jayanto/Desktop/FlatMate-BD/client/src/features/modules.ts) — Old static module catalog; **not imported anywhere**.
3. [`shared/src/hooks.ts`](file:///Users/jayanto/Desktop/FlatMate-BD/shared/src/hooks.ts) — `useAuth()` hook; **not imported anywhere** (`AuthContext` uses `onAuth` directly).
4. Legacy helpers in [`shared/src/db.ts`](file:///Users/jayanto/Desktop/FlatMate-BD/shared/src/db.ts) (`createListing`, `approveListing`, `rejectListing`, `createRequest`, `fetchRequests`, `deleteRequest`) — **unused** (replaced by `matching-store.ts` and `messaging-store.ts`).

---

## 5. Feature-by-Feature & Function-by-Function Deep Dive

### Feature 1: Authentication & Separate Panel Accounts
- **What problem it solves:** Keeps client seekers, property owners, and administrators separated with appropriate privileges.
- **How it works:**
  1. **Client (`client/src/features/account/AuthContext.tsx`):** `AuthProvider` runs `useEffect` calling `onAuth(u => ...)`. Whenever `u` is present (including persisted sessions), it calls `upsertUser(..., 'client')` to sync to `client_users/{uid}`. `login()` calls `signInWithGoogle()` (`signInWithPopup` in `shared/src/auth.ts`).
  2. **Owner (`owner/src/App.tsx`):** Subscribes to `onAuth` and syncs to `owner_users/{uid}`. Renders `PanelAccount` in the sidebar.
  3. **Admin (`admin/src/App.tsx` + `AdminLoginPage.tsx`):** Calls `signInWithEmail(email, password)`. On `onAuth`, calls `u.getIdTokenResult(true)` to force-refresh the JWT and checks `token.claims.admin === true`. If false, signs the user out immediately; if true, syncs `admin_users/{uid}`.
- **Security:** Admin privileges come **only** from Firebase Auth custom claims provisioned by `tools/provision-admin.mjs` / `tools/set-admin.mjs`, never from a client-writable Firestore field.

### Feature 2: Owner Properties & Listing Publication
- **What problem it solves:** Lets owners manage multiple buildings/hostels and publish individual rooms or whole apartments.
- **Key functions:**
  - `saveOwnerProperty` (`shared/src/property-store.ts`): Validates with `validateProperty` (`shared/src/properties.ts`) and saves to `owner_properties/{id}`.
  - `ListingPublisher` (`shared/src/MatchingForms.tsx`): Manages form state (`draft`, `depositText` leading-zero handling), embeds `LocationPicker` (Google Maps pin + geohash) and `PhotoUploader` (Storage upload + dHash), and optionally calls `aiListingDescription`.
  - `saveMatchListing` (`shared/src/matching-store.ts`): Validates with `validateListing`, forces `status: 'pending'` and `rejectionReason: ''`, computes `geohash` if `location` is set, and writes to `listings/{id}`.
- **Important rule:** Any edit by an owner or student resets `status` back to `'pending'` so an admin must re-approve it.

### Feature 3: Public Feed, Search & Deterministic Matching
- **What problem it solves:** Lets anyone browse approved listings quickly, and lets signed-in seekers get explainable, ranked roommate/room matches.
- **Key functions:**
  - `watchMatchListings('public', '', ...)` (`shared/src/matching-store.ts`): Real-time `onSnapshot` query on `listings` where `status == 'approved'`.
  - `filterListings(listings, query, type, maxRent)` (`client/src/features/listings/data.ts`): Filters in-memory by post type, substring match (`title`, `area`, `author`), and `rent + (utilities ?? 0) <= maxRent`.
  - `matchListing(profile, listing)` & `rankListings(profile, listings, viewerUid)` (`shared/src/matching.ts`):
    1. Excludes viewer's own posts (`l.authorUid !== viewerUid`).
    2. Checks hard filters: `status === 'approved'`, `seats > 0`, `!needsCompletion`, `utilities != null`, `minBudget <= rent + utilities <= maxBudget`, `area`, `allowedTenantTypes`/`tenantType`, `rentAudience`, `gender`, `smokingRequirement`, and `moveIn` dates.
    3. Runs `alignment(wanted, actual)` with weights: `smoking: 4`, `sleep: 3`, `cleanliness: 3`, `noise: 3`, `guests: 2`, `meal: 2`, `amenities: 2`, `gas: 1`.
    4. Numeric scales (`1–5`) score $1 - |desired - value| / 4$. Essential mismatches or unknowns set `blocked = true`.
    5. For `Roommate needed` posts, runs reverse alignment (`alignment(listing.preferences, profile.habits)`) and takes `Math.min(forward.score, reverse.score)`.
    6. For students with a `universityId` and a listing `location`, blends campus commute score (`commuteForStudent`) at **15%** into the soft score (`blendCommute`).

### Feature 4: Geo, Maps & Universities
- **Key functions:** `haversineKm` (`distance.ts`), `encodeGeohash` (`geohash.ts`), `geohashCoverForRadius` (`geoCover.ts`), `fetchNearbyApproved` (`listingQueries.ts` — queries up to 30 geohash cells in parallel), `useLiveLocation` (`maps/useLiveLocation.ts` — browser GPS kept in React state only, never saved to Firestore), `UniversitiesView` (`admin/src/features/UniversitiesView.tsx`).

### Feature 5: Photo Upload & Duplicate Detection
- **Key functions:** `prepareImage` (`shared/src/media/imageUpload.ts`) draws the image onto an HTML `<canvas>` (resizing and stripping EXIF metadata), computes a 64-bit `dHash` (`photoHash.ts`), and exports a JPEG `Blob`. `uploadListingPhoto` (`storage.ts`) uploads to `listings/{uid}/{listingId}/{uuid}.jpg`. `duplicatePhotoOwners` flags if the same photo hash is used by a *different* owner.

### Feature 6: In-App Messaging & Transactional Seat Requests
- **Why Cloud Functions are used:** Seat acceptance must atomically decrement `listings.seats` (and update `occupancyStatus`) while updating `seatRequests.status` — clients cannot safely do that without risking race conditions or forged seat counts.
- **Flow:**
  - `startConversation` callable (`functions/src/messaging/callables.ts`): Checks listing is `approved`, not own listing, neither user blocked the other (`blocks`), enforces 30 new threads/day (`rateLimits`), and creates/returns `conversations/{listingId}__{uid}`.
  - `sendMessage` callable: Checks participant membership, blocks, 1–1000 char limit, 200 messages/day, writes `conversations/{id}/messages/{mid}` and updates preview.
  - `requestSeat` callable: Checks 1–5 seats, enough available seats, no existing `pending` request for that listing, 20 requests/day, writes `seatRequests/{id}`.
  - `seatDecision` callable (`functions/src/index.ts` + `seats/logic.ts`): Runs `db.runTransaction` to `accepted`, `declined`, or `released`, updating `listings.seats` atomically.

### Feature 7: Notifications & Web Push (FCM)
- **Triggers (`functions/src/notifications/triggers.ts`):** `notifyOnMessage` (on `conversations/{id}/messages/{mid}` create) and `notifyOnSeatRequest` (on `seatRequests/{id}` create), plus `seatDecision` calling `writeNotification`.
- **Push (`functions/src/notifications/push.ts` + `shared/src/push/push.ts`):** Looks up `pushTokens` for `recipientUid`, sends via `getMessaging().sendEachForMulticast`, and deletes dead tokens FCM reports as `messaging/registration-token-not-registered` or `invalid-registration-token`.
- **Note:** Message notification bodies never include the actual chat message text (privacy by design).

### Feature 8: Moderation, Blocking, Reporting & ID Verification
- **Blocking (`shared/src/moderation/moderation-store.ts`):** `blockUser` writes `blocks/{blockerUid}_{blockedUid}` directly (rules prevent self-blocking).
- **Reporting (`submitReport` callable):** Rate-limited (20/day), writes `reports/{id}`. Admin resolves in `ModerationView.tsx`.
- **ID Verification (`submitIdentity` callable + `decideVerification`):** Client uploads JPEG/PNG (`< 5 MB`) to `idVerifications/{uid}/{file}` in Storage, calls `submitIdentity`, admin previews in `ModerationView.tsx`, then `decideVerification` **deletes the ID photo from Storage**, updates `identityVerifications/{uid}` (`status: 'verified' | 'rejected'`, `storagePath: deleteField()`), and sets/deletes `verifiedUsers/{uid}` (public badge).

### Feature 9: AI Assistant (`functions/src/ai/` + `shared/src/ai/client.ts`)
- Single callable `ai` in `asia-southeast1` with `ANTHROPIC_API_KEY` secret and 30 requests/UTC day quota (`aiUsage/{uid}_{day}`).
- 4 tasks: `parsePreferences`, `listingDescription`, `explainMatch`, and `scamCheck` (`admin` custom claim required).
- Prompt injection defense (`guard.ts`): Wraps user input in XML-like tags and strips closing delimiters. AI output is **advisory only** and never alters eligibility, ranking, or approval.

---

## 6. Cloud Functions API Reference (`functions/src/index.ts`)

All callables use Firebase HTTPS Callable protocol (`POST`, JSON `{ data: ... }`, Firebase Auth ID token in `Authorization: Bearer ...` header) deployed to `asia-southeast1`.

| Callable / Trigger | Auth & Limits | Request `data` Fields | Response | Called From |
|---|---|---|---|---|
| `ai` | Signed-in (`scamCheck` requires `admin: true`); 30/day UTC; 6000 char cap | `{ task: AiTask, payload: object }` | `ParsePreferencesResult \| DescriptionResult \| ExplainResult \| ScamResult` | `shared/src/ai/client.ts` |
| `startConversation` | Signed-in; 30/day; block & approved-listing check | `{ listingId: string, requesterName: string }` | `{ id: string }` | `shared/src/messaging/messaging-store.ts` |
| `sendMessage` | Signed-in participant; 200/day; 1–1000 chars; block check | `{ conversationId: string, text: string }` | `{ ok: true }` | `shared/src/messaging/messaging-store.ts` |
| `requestSeat` | Signed-in; 20/day; 1–5 seats; 1 pending per listing | `{ listingId: string, seats: number, requesterName: string }` | `{ id: string }` | `shared/src/messaging/messaging-store.ts` |
| `seatDecision` | Listing poster only; atomic transaction | `{ requestId: string, decision: 'accepted' \| 'declined' \| 'released' }` | `{ status: SeatStatus }` | `shared/src/messaging/messaging-store.ts` |
| `submitReport` | Signed-in; 20/day; 500 char details cap | `{ targetType: 'listing', targetId: string, reason: ReportReason, details?: string }` | `{ id: string }` | `shared/src/moderation/moderation-store.ts` |
| `submitIdentity` | Signed-in; 3/day; path must match `idVerifications/{uid}/...` | `{ storagePath: string }` | `{ ok: true }` | `shared/src/moderation/moderation-store.ts` |
| `notifyOnMessage` | Firestore `onDocumentCreated` trigger | `conversations/{cid}/messages/{mid}` | Writes `notifications` + FCM push | Server trigger |
| `notifyOnSeatRequest` | Firestore `onDocumentCreated` trigger | `seatRequests/{rid}` | Writes `notifications` + FCM push | Server trigger |

---

## 7. Complete Data Flow Diagrams

### A. Client Seat Request & Owner Acceptance
```mermaid
sequenceDiagram
    actor Seeker
    participant UI as ContactPoster.tsx
    participant Store as messaging-store.ts
    participant Fn as Functions (requestSeat / seatDecision)
    participant DB as Cloud Firestore
    participant Trigger as notifyOnSeatRequest

    Seeker->>UI: Clicks "Request seat"
    UI->>Store: requestSeat(poster, requester, 1)
    Store->>Fn: httpsCallable('requestSeat')
    Fn->>DB: Verify approved listing, seats >= 1, daily limit
    Fn->>DB: Write seatRequests/{id} (status: 'pending')
    DB-->>Trigger: onDocumentCreated
    Trigger->>DB: Write notifications/{id} for owner + FCM push
    Note over Fn,DB: Later, Owner clicks "Accept" in OwnerSeatRequests
    Fn->>DB: Transaction: seatRequests.status = 'accepted', listings.seats -= 1
    Fn->>DB: Write notifications/{id} for seeker + FCM push
```

### B. Client Search & For You Matching
```mermaid
flowchart LR
    A[User opens / or /matches] --> B[watchMatchListings 'public']
    B --> C[(Firestore: listings where status == 'approved')]
    C --> D[App.tsx: filter Owner rentals & Student roommate posts]
    D --> E{Route?}
    E -- "/ (Find a room)" --> F[filterListings: text, type, budget]
    E -- "/matches (For You)" --> G[watchMatchProfile 'matching_profiles/{uid}']
    G --> H[rankListings: hard filters -> essential gates -> weighted score + 15% commute]
    F --> I[Render Listing Cards]
    H --> I
```

---

## 8. Security Analysis Summary

### Strengths Verified
- **Server-side Admin Claims:** `firestore.rules`, `storage.rules`, and `functions/src/index.ts` all verify `request.auth.token.admin == true` (never trusting client role strings).
- **Private Data Isolation:** `matching_profiles/{uid}` is readable only by the owner; `conversations` & `messages` only by `participants`; `identityVerifications` only by owner & admin (and ID photos are deleted from Storage after review); `rateLimits` & `aiUsage` are completely closed to clients via catch-all deny.
- **Privileged Writes via Cloud Functions:** Chat messages, seat requests/decisions, reports, AI calls, and ID submissions all run through validated, rate-limited Cloud Functions.

### Remaining Security / Operational Notes
1. **App Check Enforcement:** `ENFORCE_APP_CHECK=true` is not yet enabled on Cloud Functions until `VITE_RECAPTCHA_SITE_KEY` is configured on all 3 frontends.
2. **Legacy Rules Tests in Sandbox:** `npm --prefix tools run test:rules` must be run in your local terminal (outside sandbox) with Java 21+ before deploying `firestore.rules`.
3. **Environment Secrets:** Never commit `.env`, `.env.local`, `functions/.env`, or `*firebase-adminsdk*.json` (all protected by `.gitignore`). `ANTHROPIC_API_KEY` must only live in Firebase Functions Secrets (`firebase functions:secrets:set ANTHROPIC_API_KEY`).

---

## 9. Dependency Analysis (`package.json`)

- **Core (`client`, `owner`, `admin`, `shared`):** `react`, `react-dom`, `firebase`, `react-router-dom` (used in `client`; installed in `owner`/`admin` templates too), `tailwindcss`, `@tailwindcss/vite`.
- **i18n (`client` only):** `i18next` and `react-i18next` — actively used across `client/src/`.
- **Functions (`functions`):** `firebase-admin ^14.6.0`, `firebase-functions ^7.4.0` — actively used by all callables/triggers (no third-party Anthropic SDK; uses native `fetch` in `anthropic.ts`).
- **Testing & Tooling (`root`, `client`, `tools`):** `@playwright/test` (used by `client/e2e/`), `@firebase/rules-unit-testing` & `firebase-tools` (used by `tools/rules.test.mjs`), `oxlint`, `prettier`, `typescript`, `@types/google.maps`.

---

## 10. Implementation Status Table

| Feature | Status | Frontend | Backend | Database | Notes |
|---|---|---|---|---|---|
| **Client Google Auth & Profile Sync** | **Fully Implemented** | `AuthContext.tsx`, `GoogleLoginPage.tsx`, `UserMenu.tsx` | `shared/src/auth.ts`, `db.ts` | `client_users` | Active |
| **Owner Multi-Property & Listings** | **Fully Implemented** | `PropertyWorkspace.tsx`, `ListingPublisher` | `property-store.ts`, `matching-store.ts` | `owner_properties`, `listings`, `owner_users` | Active |
| **Admin Custom-Claim Gate & Users** | **Fully Implemented** | `AdminLoginPage.tsx`, `UsersView.tsx`, `MatchingReview` | `tools/set-admin.mjs`, `db.ts` | `admin_users`, `listing_reviews` | Active |
| **Search & Deterministic Matching** | **Fully Implemented** | `App.tsx`, `data.ts`, `MatchingProfile` | `matching.ts`, `matching-store.ts` | `matching_profiles`, `listings` | Active (67 unit tests pass) |
| **Geo, Maps & Universities** | **Fully Implemented** | `LocationPicker`, `NearbyMap`, `ListingNearby`, `UniversitiesView` | `shared/src/geo/*` | `universities`, `listings.geohash` | Needs `VITE_GOOGLE_MAPS_API_KEY` for map tiles |
| **Listing Photo Upload & dHash** | **Fully Implemented** | `PhotoUploader.tsx` | `imageUpload.ts`, `photoHash.ts`, `storage.ts` | Storage `listings/` + `listings.photos` | Needs Blaze plan for Storage |
| **Messaging & Seat Requests** | **Fully Implemented** | `Inbox`, `SeatRequests`, `ContactPoster`, `MessagesPage` | `functions/src/messaging/`, `seats/` | `conversations`, `messages`, `seatRequests` | Composite index added |
| **In-App Notifications & FCM Push** | **Partially Implemented** | `NotificationsPanel`, `NotificationsPage`, `PushToggle`, SW | `functions/src/notifications/` | `notifications`, `pushTokens` | In-app works; FCM push needs `VITE_FIREBASE_VAPID_KEY` & HTTPS deploy |
| **Reports, Blocking & ID Verification** | **Fully Implemented** | `ReportButton`, `BlockButton`, `IdentityVerification`, `ModerationView` | `functions/src/moderation/` | `reports`, `blocks`, `identityVerifications`, `verifiedUsers`, Storage `idVerifications/` | Active |
| **AI Assistant (Claude)** | **Partially Implemented** | `shared/src/ai/client.ts` + UI buttons | `functions/src/ai/` | `aiUsage` | Needs `ANTHROPIC_API_KEY` secret & Blaze plan |
| **Bilingual EN / BN Localization** | **Fully Implemented** | `client/src/i18n/`, `LanguageSwitcher`, `matchingLabels.ts` | — | — | Client + shared matching labels |
| **Owner Services Tab** | **UI Only** | `owner/src/App.tsx` | None | None | Explicitly labelled local demo |
| **Online Payments / SMS OTP** | **Not Implemented** | None | None | None | Out of current scope |

---

## 11. What You Should Learn First to Master This Project

1. **React Fundamentals in Your App:** Read [`client/src/features/account/AuthContext.tsx`](client/src/features/account/AuthContext.tsx) and [`client/src/App.tsx`](client/src/App.tsx) to see how `useState`, `useEffect`, React Context, and `react-router-dom` work together.
2. **Firestore Real-Time Listeners:** Read [`shared/src/matching-store.ts`](shared/src/matching-store.ts) to see how `onSnapshot` streams live data into React state.
3. **Deterministic Matching Logic:** Read [`shared/src/matching.ts`](shared/src/matching.ts) (`matchListing` and `rankListings`) and [`tests/matching.test.mjs`](tests/matching.test.mjs) to understand every filter and score calculation.
4. **Cloud Functions & Transactions:** Read [`functions/src/index.ts`](functions/src/index.ts) (`seatDecision` and `ai`) to see why sensitive logic runs on the server instead of the browser.
5. **Security Rules:** Read [`firestore.rules`](firestore.rules) and [`storage.rules`](storage.rules) alongside [`tools/rules.test.mjs`](tools/rules.test.mjs) to see how every collection is locked down.
