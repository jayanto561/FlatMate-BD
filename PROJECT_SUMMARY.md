# FlatMate BD — Complete Project Summary

FlatMate BD is a **TypeScript + React + Vite** monorepo for student and shared-living accommodation in Bangladesh, backed directly by **Firebase Authentication** and **Cloud Firestore** (serverless frontend-to-Firebase architecture).

---

## 1. Technologies Used vs. Not Used

### Technologies Used
| Layer | Technology / Tool | Version / Details |
|---|---|---|
| **Frontend Framework** | React + TypeScript | React `^19.3.1`, TypeScript `~7.0.2` |
| **Build Tool & Dev Server** | Vite | `^8.4.0` (separate dev ports: `5173`, `5174`, `5175`) |
| **Routing** | React Router DOM | `^7.18.7` (`BrowserRouter`, SPA rewrites in `vercel.json`) |
| **Styling** | Tailwind CSS + Custom CSS | Tailwind CSS `^4.3.5` (`@tailwindcss/vite`) + per-app & shared CSS |
| **Authentication** | Firebase Authentication | Firebase JS SDK `^11.6.0` (Google OAuth popup + Email/Password + Custom Claims) |
| **Database** | Cloud Firestore | Real-time `onSnapshot` streams, transactions (`runTransaction`), security rules (`firestore.rules`) |
| **Search & Matching** | Custom client-side TypeScript engine | `filterListings` + deterministic `matchListing` / `rankListings` in `shared/src/matching.ts` |
| **Linting & Formatting** | Oxlint + Prettier | `oxlint ^1.94.0`, `prettier ^3.10.1` |
| **Testing** | Node.js built-in test runner (`node --test`) + Firebase Emulator | `tests/matching.test.mjs`, `tests/properties.test.mjs`, `tools/rules.test.mjs` |
| **Synthetic Data** | Python 3 | `scripts/generate_matching_data.py` (outputs `.demo-data/matching.json`) |
| **Runtime & Hosting** | Node.js 24 + Vercel | `.nvmrc` (`24`), `vercel.json` in `client/`, `owner/`, `admin/` |

### Technologies & Features NOT Used (Current Scope)
- **No custom backend server** (no Express, NestJS, Django, Flask, or REST/GraphQL API) — all apps talk directly to Firebase via the client SDK.
- **No SQL database** (no PostgreSQL, MySQL, MongoDB, or Prisma).
- **No AI / ML / LLM** for matching or search — matching is 100% deterministic rule-based weighted scoring.
- **No external search engine** (no Algolia, Elasticsearch, Meilisearch, or Typesense) — search/filtering runs in-memory on approved Firestore listings.
- **No Firebase Storage / image upload** — listing images use illustrative Unsplash / local static assets (`storageBucket` is in `.env` config, but `firebase/storage` is not used).
- **No in-app messaging / chat**, **no seat reservation/booking**, **no payment gateway**, **no phone OTP / NID / face identity verification**, and **no Google Maps / geolocation distance API**.

---

## 2. Monorepo Structure

| Directory | Purpose | Dev URL | Deployment Config |
|---|---|---|---|
| `client/` | Public room feed, Google login, matching preferences, personalized recommendations, and student roommate posts | `http://localhost:5173` | `client/vercel.json` |
| `owner/` | Multiple property management (`owner_properties`), live room/apartment publishing (`listings`), and owner Google sign-in | `http://localhost:5174` | `owner/vercel.json` |
| `admin/` | Admin email/password login (custom-claim gated), live listing moderation, and user management across all 3 panels | `http://localhost:5175` | `admin/vercel.json` |
| `shared/` | Shared `@shared` package: Firebase init, auth helpers, Firestore CRUD, matching engine, and shared UI forms | — | — |
| `tools/` | Admin custom-claim provisioning (`provision-admin.mjs`, `set-admin.mjs`) and Firestore rules emulator tests (`rules.test.mjs`) | — | — |
| `tests/` | Unit tests for matching (`tests/matching.test.mjs`) and properties (`tests/properties.test.mjs`) | — | — |
| `scripts/` | Build/env validation (`validate-build-env.mjs`, `verify-build.mjs`) and synthetic data generator (`generate_matching_data.py`) | — | — |
| `docs/` | [Firebase setup](docs/firebase-setup.md), [Vercel deployment](docs/deployment.md), and [Requirements](docs/requirements.md) | — | — |

Each app imports shared modules through the `@shared` Vite/TS alias and initializes the Firebase app singleton once in `src/boot.ts` using `VITE_FIREBASE_*` environment variables.

---

## 3. Authentication & Separate User Collections

Each panel stores its authenticated users in its own Firestore collection ("folder"), configured in `shared/src/db.ts` (`USER_PANEL_COLLECTIONS`):

| Panel | Auth Method | Firestore Collection | Access & Authorization |
|---|---|---|---|
| **Client** | Google Sign-In (`signInWithGoogle`) | `client_users/{uid}` | User can read/create/update their own doc (`status` & `role` protected); admins have full access |
| **Owner** | Google Sign-In (`PanelAccount` / `onAuth`) | `owner_users/{uid}` | User can read/create/update their own doc; admins have full access |
| **Admin** | Email & Password (`signInWithEmail`) | `admin_users/{uid}` | Requires Firebase Auth custom claim `admin: true` (`token.claims.admin === true`) and non-suspended status |

---

## 4. Portal Breakdown: Live vs. Local Demo Features

### Client Portal (`client/src/App.tsx`)
- **Live (Firebase Auth + Firestore):**
  - `/` & `/dashboard`: Public feed of all **approved** owner rentals (`Room for rent`, `Apartment for rent`) and student `Roommate needed` posts, streamed live from Firestore.
  - `/login`: Google Sign-In (`GoogleLoginPage.tsx`); redirects to `/` upon authentication and syncs user profile to `client_users`.
  - **Navigation bar**: `Find a room` (`/`), `For You` (`/matches`), and `Preferences` (`/profile`).
  - `/matches` (**For You**): Personalized preference-ranked recommendations (`feed(true)`).
  - `/profile` (**Preferences**): Private matching preferences form (`MatchingProfile`, persisted in `matching_profiles/{uid}`), with **Save preferences**, **Clear Preferences**, and **Find Flatmates** actions.
  - `/post`: Student roommate post publisher (`ListingPublisher`), saved to `listings` with `status: 'pending'`.
  - `/rooms/:id`: Listing detail view.
  - `/submitted`: Confirmation page after submitting a listing.

### Owner Portal (`owner/src/App.tsx`)
- **Live (Firebase Auth + Firestore):**
  - **Overview** & **Property details**: Create and manage multiple properties in `owner_properties` via `PropertyWorkspace`.
  - **Live listings**: Publish and edit room/apartment listings linked to a property (`propertyId`, `unitName`, `occupancyStatus`) via `ListingPublisher` (`shared/src/MatchingForms.tsx`). Any edit resets `status` to `'pending'` for admin re-approval. The **One-time deposit (৳)** field defaults to `0`, replaces the leading `0` when typing, allows clearing while editing, and saves `0` if left empty on submission.
  - **Sidebar Account** (`PanelAccount` / `onAuth`): Google Sign-In syncing to `owner_users`.
- **Local Demo Only (in-memory React state):**
  - **Services** and **Requests** tabs remain local frontend demonstrations.

### Admin Portal (`admin/src/App.tsx`)
- **Live (Firebase Auth + Firestore):**
  - **Login Gate** (`AdminLoginPage.tsx`): Email/password sign-in verified via `u.getIdTokenResult(true)` checking `claims.admin === true`.
  - **Live listings** & **Listing history**: Real-time moderation via `MatchingReview` — approves or rejects pending `listings` with a required rejection reason and creates an immutable `listing_reviews` audit record inside a Firestore transaction.
  - **Users** (`UsersView.tsx`): Switches between `client_users`, `owner_users`, and `admin_users` tabs; supports search, role/status filtering, updating `role` or `status` (`active` / `suspended`), and deleting user documents.
- **Local Demo Only (in-memory React state):**
  - **All submissions / Property / Room / Service / Roommate post / Activity** tabs remain local sample queues.

---

## 5. Search & Matching System

FlatMate BD uses a **two-part client-side system** on top of live Firestore `listings` (streamed via `watchMatchListings` in `shared/src/matching-store.ts`):

### A. Search & Filter Bar (`filterListings` in `client/src/features/listings/data.ts`)
Used on `/`, `/dashboard`, and `/matches`:
- **Status & Type**: Only `approved` listings matching `Room for rent`, `Apartment for rent`, or `Roommate needed` (plus optional type filter).
- **Text Query**: Case-insensitive substring match across `title`, `area`, and `author`.
- **Budget Filter**: Checks `rent + (utilities ?? 0) <= maxRent` (excludes listings with `utilities === null` when a budget cap is selected).
- **Sorting**: Supports **Newest first** / **Best match** (`recent`), **Low to high** (`low`), and **High to low** (`high`).

### B. Deterministic Matching & Ranking (`matchListing` & `rankListings` in `shared/src/matching.ts`)
Used on `/matches` when a signed-in user has a saved `MatchProfile`:
1. **Self-exclusion**: Excludes listings authored by the viewer (`l.authorUid !== viewerUid`).
2. **Hard eligibility filters** (returns `null` if any fail):
   - `status === 'approved'`, `seats > 0`, `needsCompletion` is falsy.
   - `utilities != null` and `minBudget <= rent + utilities <= maxBudget`.
   - `area` contains the user's preferred area (normalized, case-insensitive).
   - `allowedTenantTypes` / `tenantType` matches `profile.occupation` (if specified).
   - `gender` matches `profile.gender` (if specified).
   - `smokingRequirement` (`any`, `non-smoker`, `outside-only`, `smoker`) is satisfied by `profile.habits.smoking`.
   - `moveIn` date falls between `availableFrom` and `availableUntil` (if `profile.moveIn` is set).
3. **Essential preference gates**: Any key in `essential[]` must match with `similarity === 1` and cannot be missing/unknown; otherwise the listing is blocked.
4. **Weighted soft scoring** (`alignment` weights):
   - `smoking` (**4**), `sleep` (**3**), `cleanliness` (**3**), `noise` (**3**), `guests` (**2**), `meal` (**2**), `amenities` (**2**), `gas` (**1**).
   - Numeric scales (`cleanliness`, `guests`, `noise`) use partial ordinal similarity: $1 - |desired - value| / 4$.
   - `amenities` scores the fraction of desired facilities present; categorical fields (`smoking`, `sleep`, `meal`, `gas`) score `1` or `0`.
   - Missing listing fields are excluded from the score denominator and reduce **coverage** (`evaluated / total`).
5. **Mutual vs. one-way scoring**:
   - **Owner rentals** (`Room for rent`, `Apartment for rent`) score **one-way** (seeker preferences vs. listing).
   - **Roommate posts** (`Roommate needed`) score **both directions** (forward + reverse) and take `Math.min(forward.score, reverse.score)` and `Math.min(forward.coverage, reverse.coverage)`.
6. **Final sort order**: Highest `score` → highest `coverage` → lowest `rent` → `id` tiebreaker.
7. **Note on religion**: Religion is not collected or used in the matching engine.

---

## 6. Cloud Firestore Collections & Security Rules (`firestore.rules`)

| Collection | Purpose |
|---|---|
| `client_users/{uid}` | Client panel user profiles |
| `owner_users/{uid}` | Owner panel user profiles |
| `admin_users/{uid}` | Admin panel user profiles |
| `matching_profiles/{uid}` | Private client living habits, budget, area, move-in date, and roommate preferences |
| `owner_properties/{id}` | Owner-managed buildings/hostels/apartments |
| `listings/{id}` | Room, apartment, and roommate listings (`pending` / `approved` / `rejected`) with strict schema validation |
| `listing_reviews/{id}` | Immutable admin approval/rejection audit records |
| `listing_import_sources/{id}` | Admin-archived metadata for imported/legacy listings |
| `requests/{id}` | Student room/roommate requests |

Security rules in `firestore.rules` enforce:
- Suspended users (`status == 'suspended'` in any user collection) are blocked from creating/updating profiles, properties, listings, or requests.
- Users cannot self-elevate `role` or `status` on their own user documents.
- Public reads on `listings` are restricted to `status == 'approved'` (plus author and admin reads).
- Admin writes/moderation require the Firebase Auth custom claim `admin == true`.

---

## 7. Key Commands (`package.json`)

```sh
npm run setup          # Install dependencies in shared, client, owner, admin
npm run dev:client     # Start client app (port 5173)
npm run dev:owner      # Start owner app (port 5174)
npm run dev:admin      # Start admin app (port 5175)
npm run test:matching  # Run unit tests in tests/matching.test.mjs & tests/properties.test.mjs
npm run check          # Run typecheck, oxlint, prettier format:check, and vite build across all packages
npm run deploy:check   # Validate build env, run matching tests, run full check, and verify build outputs
npm run data:generate  # Generate synthetic matching dataset into .demo-data/matching.json
```
