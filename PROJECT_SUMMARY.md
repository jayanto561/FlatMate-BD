# FlatMate BD — Complete Project Summary

FlatMate BD is a **TypeScript + React + Vite** monorepo with **Firebase Cloud Functions** for student and shared-living accommodation in Bangladesh, backed by **Firebase Authentication**, **Cloud Firestore**, **Firebase Storage**, **Firebase Cloud Messaging (FCM)**, **Firebase App Check**, **Google Maps**, and **Anthropic AI** (via Cloud Functions).

---

## 1. Technologies Used vs. Not Used

### Technologies Used
| Layer | Technology / Tool | Details |
|---|---|---|
| **Frontend Framework** | React + TypeScript | React `^19.3.1`, TypeScript `~7.0.2` |
| **Build Tool & Dev Server** | Vite | `^8.4.0` (dev ports: `5173` client, `5174` owner, `5175` admin) |
| **Routing** | React Router DOM | `^7.18.7` (`BrowserRouter`, SPA rewrites in `vercel.json`) |
| **Styling** | Tailwind CSS + Custom CSS | Tailwind CSS `^4.3.5` (`@tailwindcss/vite`) + per-app & shared CSS |
| **Internationalization (i18n)** | Custom EN / BN system | English & Bangla UI and matching labels (`client/src/i18n/`, `shared/src/matchingLabels.ts`) |
| **Authentication** | Firebase Authentication | Firebase JS SDK `^11.6.0` (Google OAuth popup + Email/Password + `admin` Custom Claims) |
| **Database** | Cloud Firestore | Real-time `onSnapshot` streams, transactions, composite indexes (`firestore.indexes.json`), security rules (`firestore.rules`) |
| **Backend / Serverless** | Firebase Cloud Functions | `firebase-functions ^7.4.0`, `firebase-admin ^14.6.0` (Node 24, region `asia-southeast1`) |
| **File Storage** | Firebase Storage | `storage.rules` for listing photos & private ID verification uploads |
| **AI Features** | Anthropic API (server-side) | Called via `ai` Cloud Function (`ANTHROPIC_API_KEY` secret) for preference parsing, listing descriptions, match explanations, and admin scam checks |
| **Maps & Geolocation** | Google Maps JS API + Geohash | `LocationPicker`, `NearbyMap`, geocoding, Haversine distance, geohash cover queries, and campus commute estimates |
| **Push Notifications** | Firebase Cloud Messaging (FCM) | `client/public/firebase-messaging-sw.js`, `pushTokens`, and `notifications` triggers |
| **Security** | Firebase App Check | Optional reCAPTCHA v3 (`VITE_RECAPTCHA_SITE_KEY` / `ENFORCE_APP_CHECK`) |
| **Testing, Lint & Format** | Node test runner, Playwright, Oxlint, Prettier | `node --test` (unit + Firestore rules emulator tests), Playwright E2E (`client/e2e/`), `oxlint`, `prettier` |
| **Synthetic Data** | Python 3 | `scripts/generate_matching_data.py` (outputs `.demo-data/matching.json`) |
| **Runtime & Hosting** | Node.js 24 + Vercel + Firebase | `.nvmrc` (`24`), `vercel.json` per frontend app, Firebase for Rules/Storage/Functions |

### Technologies & Features NOT Used
- **No self-hosted backend server** (no Express, NestJS, Django, or Flask) — backend logic runs in **Firebase Cloud Functions** (`functions/`).
- **No SQL database** (no PostgreSQL, MySQL, MongoDB, or Prisma).
- **No external search service** (no Algolia, Elasticsearch, Meilisearch, or Typesense) — search/filtering uses Firestore geohash/approved queries plus client-side filtering & matching.
- **No payment gateway / online rent checkout** (rent, utilities, and deposits are displayed/agreed off-platform).
- **No SMS/Phone OTP provider** (identity verification uses private ID photo upload + admin review in `identityVerifications`).

---

## 2. Monorepo Structure

| Directory | Purpose | Dev URL | Config |
|---|---|---|---|
| `client/` | Public room feed, Google login, EN/BN i18n, matching preferences, For You recommendations, map/geo search, messaging, seat requests, ID verification, and push notifications | `http://localhost:5173` | `client/vercel.json` |
| `owner/` | Multiple property management (`owner_properties`), live room/apartment publishing (`listings`) with photo uploads & map pins, seat request decisions, messaging, and owner Google sign-in | `http://localhost:5174` | `owner/vercel.json` |
| `admin/` | Admin email/password login (custom-claim gated), live listing moderation, user management across 3 panels, reports & ID verification (`ModerationView`), and university management (`UniversitiesView`) | `http://localhost:5175` | `admin/vercel.json` |
| `shared/` | Shared `@shared` package: Firebase init, auth, Firestore stores, matching engine, geo/maps, messaging, moderation, notifications, AI client, and shared UI forms | — | — |
| `functions/` | Firebase Cloud Functions (`ai`, `seatDecision`, `submitReport`, `sendMessage`, `requestSeat`, `startConversation`, `submitIdentity`, `notifyOnMessage`, `notifyOnSeatRequest`) | — | `firebase.json` |
| `tools/` | Admin custom-claim scripts (`provision-admin.mjs`, `set-admin.mjs`), legacy migration (`migrate-legacy-listings.mjs`), and Firestore emulator rules tests (`rules.test.mjs`) | — | — |
| `tests/` | Unit tests (`matching`, `properties`, `geo`, `geoCover`, `geohash`, `i18n`, `messaging`, `migration`, `photoHash`) | — | — |
| `scripts/` | Build/env validation (`validate-build-env.mjs`, `verify-build.mjs`) and synthetic data generator (`generate_matching_data.py`) | — | — |
| `docs/` | [Firebase setup](docs/firebase-setup.md), [Vercel deployment](docs/deployment.md), [Integration guide](docs/INTEGRATION.md), [Gap analysis](docs/GAP_ANALYSIS.md), [Firebase audit](docs/FIREBASE_INTEGRATION_AUDIT.md), [Security audit](docs/FIRESTORE_SECURITY_AUDIT.md), and [Requirements](docs/requirements.md) | — | — |

---

## 3. Authentication & Separate User Collections

Each panel stores its authenticated users in its own Firestore collection (`USER_PANEL_COLLECTIONS` in `shared/src/db.ts`):

| Panel | Auth Method | Firestore Collection | Access & Authorization |
|---|---|---|---|
| **Client** | Google Sign-In (`signInWithGoogle`) | `client_users/{uid}` | User can read/create/update their own doc (`status` & `role` protected); admins have full access |
| **Owner** | Google Sign-In (`PanelAccount` / `onAuth`) | `owner_users/{uid}` | User can read/create/update their own doc; admins have full access |
| **Admin** | Email & Password (`signInWithEmail`) | `admin_users/{uid}` | Requires Firebase Auth custom claim `admin: true` (`token.claims.admin === true`) and non-suspended status |

---

## 4. Portal Breakdown: Live vs. Local Demo Features

### Client Portal (`client/src/App.tsx`)
- **Navigation bar**: `Find a room` (`/`), `For You` (`/matches`), and `Preferences` (`/profile`), plus messaging/notifications/i18n controls.
- **Live (Firebase Auth, Firestore, Storage, Functions, Maps, FCM):**
  - `/` & `/dashboard`: Public feed of **approved** owner rentals (`Room for rent`, `Apartment for rent`) and student `Roommate needed` posts, with map/nearby geo search.
  - `/login`: Google Sign-In (`GoogleLoginPage.tsx`); redirects to `/` and syncs profile to `client_users`.
  - `/matches` (**For You**): Personalized preference-ranked recommendations (`feed(true)`), including optional AI match explanation (`aiExplainMatch`).
  - `/profile` (**Preferences**): Private matching preferences (`MatchingProfile`, saved to `matching_profiles/{uid}`), with **Save preferences**, **Clear Preferences**, and **Find Flatmates** actions, plus optional AI preference parsing (`aiParsePreferences`) and ID verification (`IdentityVerification`).
  - `/post`: Student roommate post publisher (`ListingPublisher`), saved to `listings` with `status: 'pending'` and optional listing photos.
  - `/rooms/:id`: Listing detail view with seat requests (`requestSeat`), messaging (`startConversation`), reporting (`ReportButton`), and blocking (`BlockButton`).
  - `/messages`: In-app conversations and seat requests (`MessagesPage`).
  - `/notifications`: In-app notification feed and FCM push opt-in (`NotificationsPage` + `PushToggle`).
  - `/submitted`: Confirmation page after submitting a listing.

### Owner Portal (`owner/src/App.tsx`)
- **Live (Firebase Auth, Firestore, Storage, Functions, Maps):**
  - **Overview** & **Property details**: Create and manage multiple properties in `owner_properties` via `PropertyWorkspace` (with map pin picker).
  - **Live listings**: Publish and edit room/apartment listings (`propertyId`, `unitName`, `occupancyStatus`, photos) via `ListingPublisher` (`shared/src/MatchingForms.tsx`). Any edit resets `status` to `'pending'`. The **One-time deposit (৳)** field defaults to `0`, replaces the leading `0` when typing, allows clearing while editing, and saves `0` if left empty on submission.
  - **Seat requests & Messaging**: Accept/decline/release seat requests transactionally via `seatDecision` and chat with applicants via `Inbox`.
  - **Sidebar Account** (`PanelAccount` / `onAuth`): Google Sign-In syncing to `owner_users`.
- **Local Demo Only:** Sample **Services** placeholder tab in `owner/src/App.tsx` (Requests is now live via `OwnerSeatRequests`).

### Admin Portal (`admin/src/App.tsx`)
- **Live (Firebase Auth, Firestore, Storage, Functions):**
  - **Login Gate** (`AdminLoginPage.tsx`): Email/password sign-in verified via `u.getIdTokenResult(true)` checking `claims.admin === true`.
  - **Live listings** & **Listing history**: Real-time moderation via `MatchingReview` (with optional `aiScamCheck`), approving or rejecting pending `listings` and writing immutable `listing_reviews` audit records.
  - **Users** (`UsersView.tsx`): Manage `client_users`, `owner_users`, and `admin_users` (search, filter, role/status updates, delete).
  - **Moderation** (`ModerationView.tsx`): Review open `reports` and `identityVerifications` (granting/revoking `verifiedUsers` badges).
  - **Universities** (`UniversitiesView.tsx`): Manage campus coordinates in `universities` for student commute scoring.
  - *(All 5 Admin views are live Firestore-backed; the legacy local sample queues have been removed.)*

---

## 5. Search, Geo & Matching System

### A. Search & Filter Bar (`filterListings` in `client/src/features/listings/data.ts`)
Used on `/`, `/dashboard`, and `/matches`:
- **Status & Type**: Only `approved` listings matching `Room for rent`, `Apartment for rent`, or `Roommate needed` (plus optional type filter).
- **Text Query**: Case-insensitive substring match across `title`, `area`, and `author`.
- **Budget Filter**: Checks `rent + (utilities ?? 0) <= maxRent` (excludes listings with `utilities === null` when a budget cap is selected).
- **Geo / Nearby**: Optional geohash-cover queries (`fetchNearbyApproved`) and `NearbyMap` visualization.
- **Sorting**: **Newest first** / **Best match** (`recent`), **Low to high** (`low`), and **High to low** (`high`).

### B. Deterministic Matching & Ranking (`matchListing` & `rankListings` in `shared/src/matching.ts`)
Used on `/matches` when a signed-in user has a saved `MatchProfile`:
1. **Self-exclusion**: Excludes listings authored by the viewer (`l.authorUid !== viewerUid`).
2. **Hard eligibility filters**: `status === 'approved'`, `seats > 0`, `!needsCompletion`, `utilities != null`, `minBudget <= rent + utilities <= maxBudget`, `area` match, `allowedTenantTypes` / `tenantType` / `rentAudience` match, `gender` match, `smokingRequirement` (`any`, `non-smoker`, `outside-only`, `smoker`), and `moveIn` date within `availableFrom`–`availableUntil`.
3. **Essential preference gates**: Any key in `essential[]` must match with `similarity === 1` and cannot be missing.
4. **Weighted soft scoring** (`weights`): `smoking` (**4**), `sleep` (**3**), `cleanliness` (**3**), `noise` (**3**), `guests` (**2**), `meal` (**2**), `amenities` (**2**), `gas` (**1**). Numeric scales (`cleanliness`, `guests`, `noise`) use $1 - |desired - value| / 4$. Missing fields reduce **coverage** (`evaluated / total`).
5. **Student commute blending**: When a student selects a university and the listing has a map pin, commute distance (Haversine) is blended at **15%** into the soft score.
6. **Mutual vs. one-way scoring**: Owner rentals score one-way; `Roommate needed` posts score both directions and take `Math.min(forward.score, reverse.score)`.
7. **Final sort order**: Highest `score` → highest `coverage` → lowest `rent` → `id` tiebreaker. Religion is not collected or used in matching.

---

## 6. Cloud Firestore, Storage & Functions Summary

### Firebase Config & Indexes (`.firebaserc`, `firebase.json`, `firestore.indexes.json`)
- **Project Binding (`.firebaserc`)**: Default project set to `flatmate-bd`.
- **Composite Indexes (`firestore.indexes.json`)**: `listings` (`status` + `updatedAt`), `listings` (`status` + `geohash`), and `seatRequests` (`listingId` + `requesterUid` + `status`).

### Firestore Collections (`firestore.rules`)
- **Users**: `client_users/{uid}`, `owner_users/{uid}`, `admin_users/{uid}`
- **Matching & Inventory**: `matching_profiles/{uid}`, `owner_properties/{id}`, `listings/{id}`, `listing_reviews/{id}`, `listing_import_sources/{id}`, `universities/{id}`
- **Communication & Bookings**: `conversations/{id}` (+ `messages`), `seatRequests/{id}`, `requests/{id}`
- **Safety & Moderation**: `blocks/{blocker_blocked}`, `reports/{id}`, `identityVerifications/{uid}`, `verifiedUsers/{uid}`
- **Notifications & Server State**: `notifications/{id}`, `pushTokens/{token}`, `rateLimits/{uid}_{kind}_{day}`, `aiUsage/{uid}_{day}`

### Storage Buckets (`storage.rules`)
- `listings/{uid}/{listingId}/{uuid}.jpg`: Public read, owner write (max 8 photos, JPEG up to 3 MB after resize).
- `idVerifications/{uid}/{file}`: Private (owner create, admin read/delete, JPEG/PNG under 5 MB).

---

## 7. Key Commands & Latest System Check

```sh
npm run setup          # Install dependencies in shared, client, owner, admin
npm run dev:client     # Start client app (port 5173)
npm run dev:owner      # Start owner app (port 5174)
npm run dev:admin      # Start admin app (port 5175)
npm run test:matching  # Run 67 unit tests across matching, properties, geo, i18n, messaging, migration
npm --prefix functions test # Run 32 Cloud Functions unit tests
npm run check          # Run typecheck, oxlint, prettier format:check, and vite build across all packages + functions
npm run deploy:check   # Validate build env, run tests, run full check, and verify build outputs
npm --prefix tools run test:rules  # Run Firestore security rules tests against emulator (Java 21+)
npm --prefix client run e2e        # Run Playwright E2E tests against Firebase emulators
```

**Latest verification run (`2026-12-09`):**
- `npm run test:matching`: **67 / 67 passed**
- `npm --prefix functions run typecheck` & `test`: **32 / 32 passed**
- `npm run typecheck` (`shared`, `client`, `owner`, `admin`): **passed**
- *(Note: `oxlint` and `rolldown` native `.node` binaries in `shared/` and `client/` were blocked by macOS system policy inside the sandboxed terminal; run `npm run check` in your local terminal if verifying lint/build.)*
