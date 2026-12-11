# FlatMate BD — Feature → Function → API → Database Mapping

Complete end-to-end traceability map for every implemented feature across **Client**, **Owner**, **Admin**, **Shared**, and **Cloud Functions**.

---

## 1. Feature-to-Database Traceability Matrix

| Feature | Portal / Page | UI Component(s) | Key Function(s) / Hook(s) | API / Callable / SDK | Database Collection / Storage |
|---|---|---|---|---|---|
| **Client Google Auth** | Client `/login` & Header | `GoogleLoginPage`, `UserMenu` | `AuthProvider`, `useAuthContext`, `signInWithGoogle`, `onAuth`, `upsertUser` | Firebase Auth (`signInWithPopup`) + Firestore | `client_users/{uid}` |
| **Owner Google Auth** | Owner Sidebar | `PanelAccount` | `onAuth`, `signInWithGoogle`, `upsertUser(..., 'owner')` | Firebase Auth + Firestore | `owner_users/{uid}` |
| **Admin Custom-Claim Auth** | Admin Login Gate | `AdminLoginPage`, `App` | `signInWithEmail`, `onAuth`, `getIdTokenResult(true)`, `upsertUser(..., 'admin')` | Firebase Auth (custom claim `admin: true`) + Firestore | `admin_users/{uid}` |
| **Public Room Feed & Search** | Client `/` & `/dashboard` | `Feed`, `Card`, `RoomImage` | `watchMatchListings('public')`, `filterListings`, `fetchNearbyApproved` | Firestore `onSnapshot` / `getDocs` | `listings/{id}` (`status == 'approved'`) |
| **Room Details** | Client `/rooms/:id` | `Detail`, `ListingNearby`, `ContactPoster`, `VerifiedBadge` | `useParams`, `watchMatchListings`, `isVerified` | Firestore `onSnapshot` / `getDoc` | `listings/{id}`, `verifiedUsers/{uid}`, `universities/{id}` |
| **Matching Preferences** | Client `/profile` | `MatchingProfile` | `watchMatchProfile`, `saveMatchProfile`, `deleteMatchProfile`, `validateProfile` | Firestore `onSnapshot` / `setDoc` / `deleteDoc` | `matching_profiles/{uid}` |
| **For You Recommendations** | Client `/matches` | `Feed`, `Card` (with score) | `rankListings`, `matchListing`, `alignment`, `commuteForStudent`, `blendCommute` | Client-side engine on Firestore data | `listings/{id}`, `matching_profiles/{uid}`, `universities/{id}` |
| **Student Roommate Post** | Client `/post` | `ListingPublisher`, `LocationPicker`, `PhotoUploader` | `saveMatchListing`, `validateListing`, `prepareImage`, `uploadListingPhoto` | Firestore `setDoc` + Storage `uploadBytesResumable` | `listings/{id}`, Storage `listings/{uid}/{listingId}/{uuid}.jpg` |
| **Owner Properties** | Owner `Property details` | `PropertyWorkspace` | `watchOwnerProperties`, `saveOwnerProperty`, `validateProperty` | Firestore `onSnapshot` / `setDoc` | `owner_properties/{id}` |
| **Owner Live Listings** | Owner `Live listings` | `ListingPublisher`, `LocationPicker`, `PhotoUploader` | `saveMatchListing`, `newListingId`, `prepareImage`, `uploadListingPhoto` | Firestore `setDoc` + Storage | `listings/{id}`, `owner_properties/{id}`, Storage `listings/` |
| **Admin Listing Moderation** | Admin `Live listings` & `Listing history` | `MatchingReview` | `watchMatchListings('admin')`, `reviewMatchListing` | Firestore `runTransaction` | `listings/{id}`, `listing_reviews/{id}` |
| **Admin User Management** | Admin `Users` | `UsersView` | `fetchUsers`, `setUserRole`, `setUserStatus`, `removeUser` | Firestore `getDocs` / `updateDoc` / `deleteDoc` | `client_users/{uid}`, `owner_users/{uid}`, `admin_users/{uid}` |
| **Admin University Management** | Admin `Universities` | `UniversitiesView` | `watchUniversities`, `saveUniversity`, `deleteUniversity`, `universityIdFromName` | Firestore `onSnapshot` / `setDoc` / `deleteDoc` | `universities/{id}` |
| **In-App Messaging** | Client `/messages`, `/messages/:id`, Owner `Messages` | `ContactPoster`, `MessagesPage`, `Inbox` | `startConversation`, `sendMessage`, `watchMyConversations`, `watchMessages` | Callables `startConversation`, `sendMessage` (`asia-southeast1`) + Firestore | `conversations/{id}`, `conversations/{id}/messages/{mid}`, `blocks/{id}`, `rateLimits/{id}` |
| **Seat Requests & Decisions** | Client `/rooms/:id`, `/messages`, Owner `Requests` | `ContactPoster`, `MySeatRequests`, `OwnerSeatRequests` | `requestSeat`, `cancelSeatRequest`, `decideSeatRequest`, `watchSeatRequests` | Callables `requestSeat`, `seatDecision` (`asia-southeast1`) + Firestore | `seatRequests/{id}`, `listings/{id}`, `rateLimits/{id}` |
| **In-App Notifications** | Client `/notifications`, Owner `Notifications` | `NotificationsPage`, `NotificationsPanel` | `watchNotifications`, `markNotificationRead` | Triggers `notifyOnMessage`, `notifyOnSeatRequest` + `seatDecision` | `notifications/{id}` |
| **Web Push (FCM)** | Client `/notifications` | `PushToggle`, `firebase-messaging-sw.js` | `enablePush`, `pushState`, `getToken` | Firebase Messaging + Firestore `setDoc` | `pushTokens/{token}` |
| **Reporting & Blocking** | Client `/rooms/:id`, `/messages` | `ReportButton`, `BlockButton`, `ModerationView` | `fileReport`, `blockUser`, `unblockUser`, `watchOpenReports`, `resolveReport` | Callable `submitReport` + Firestore | `reports/{id}`, `blocks/{blocker_blocked}`, `rateLimits/{id}` |
| **Identity Verification** | Client `/messages`, Admin `Moderation` | `IdentityVerification`, `ModerationView` | `submitIdentity`, `watchVerifications`, `decideVerification`, `isVerified` | Storage + Callable `submitIdentity` + Firestore `writeBatch` | `identityVerifications/{uid}`, `verifiedUsers/{uid}`, Storage `idVerifications/{uid}/{file}` |
| **AI Assistant** | Client `/profile`, `/matches`, Owner `Live listings`, Admin `Live listings` | `MatchingProfile`, `Feed`, `ListingPublisher`, `MatchingReview` | `aiParsePreferences`, `aiListingDescription`, `aiExplainMatch`, `aiScamCheck` | Callable `ai` (`asia-southeast1`) → Anthropic API | `aiUsage/{uid}_{day}` |
| **Bilingual Localization (EN/BN)** | Client Header & All Client Pages | `LanguageSwitcher` | `useTranslation`, `i18n.changeLanguage` | `i18next` / `react-i18next` (local JSON) | None |
| **Legacy / Unused Code** | — | `ClientLogin.tsx`, `modules.ts` | `useAuth` (`hooks.ts`), `createListing`/`approveListing`/`rejectListing`/`createRequest`/`fetchRequests` (`db.ts`) | Not wired | — |

---

## 2. Summary Inventory

- **Total Identified Features:** 13 active feature areas (plus 1 local demo tab: Owner `Services`, and 2 out-of-scope features: Online Payments, SMS OTP)
- **Total Important Components & Core Functions Inspected:** 55+ across `client/`, `owner/`, `admin/`, `shared/`, and `functions/`
- **Total Cloud Functions Endpoints / Triggers:** 9 (`7` HTTPS callables: `ai`, `startConversation`, `sendMessage`, `requestSeat`, `seatDecision`, `submitReport`, `submitIdentity`; `2` Firestore triggers: `notifyOnMessage`, `notifyOnSeatRequest`)
- **Total Firestore Collections / Subcollections:** 19 (`client_users`, `owner_users`, `admin_users`, `matching_profiles`, `owner_properties`, `listings`, `listing_reviews`, `listing_import_sources`, `universities`, `conversations`, `conversations/{id}/messages`, `seatRequests`, `blocks`, `reports`, `identityVerifications`, `verifiedUsers`, `notifications`, `pushTokens`, `requests`, plus server-only `rateLimits` and `aiUsage` = 21 total)
- **Total Firebase Storage Paths:** 2 (`listings/{uid}/{listingId}/{uuid}.jpg`, `idVerifications/{uid}/{file}`)
- **Technologies Actually Used:** React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS 4, i18next/react-i18next, Firebase (Auth, Firestore, Storage, Cloud Functions v2, FCM, App Check), Google Maps JS API, Anthropic Claude API (server-side), Oxlint, Prettier, Node Test Runner, Playwright, Python 3 (synthetic data), Vercel.
- **Incomplete / Optional-Config Features:**
  - Owner **Services** tab (local frontend demo only)
  - **FCM Web Push** (requires `VITE_FIREBASE_VAPID_KEY` & HTTPS deploy)
  - **Google Maps UI** (requires `VITE_GOOGLE_MAPS_API_KEY`)
  - **AI Assistant** (requires `ANTHROPIC_API_KEY` Cloud Functions secret & Blaze plan)
  - **App Check Enforcement** (`ENFORCE_APP_CHECK` unset until `VITE_RECAPTCHA_SITE_KEY` is configured)
- **Security Concerns:**
  - Run `npm --prefix tools run test:rules` locally (with Java 21+) before deploying `firestore.rules` (sandbox blocked `configstore` access).
  - Never commit `.env`, `.env.local`, `functions/.env`, or `*firebase-adminsdk*.json`.
- **Recommended Learning Order:**
  1. `client/src/App.tsx` & `client/src/features/account/AuthContext.tsx` (React + Routing + Auth)
  2. `shared/src/matching-store.ts` (Firestore `onSnapshot` listeners)
  3. `shared/src/matching.ts` (Deterministic matching & scoring)
  4. `functions/src/index.ts` (Cloud Functions callables & transactions)
  5. `firestore.rules` & `storage.rules` (Database & file security)
