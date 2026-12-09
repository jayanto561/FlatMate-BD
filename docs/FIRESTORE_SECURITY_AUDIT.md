# Firestore Security Audit — FlatMate BD

**Project ID:** `flatmate-bd`  
**Audit Date:** 2026-12-09  
**Scope:** `firestore.rules`, `firestore.indexes.json`, `tools/rules.test.mjs`

---

## 1. Collections & Permissions

| Collection / Subcollection | Read | Create | Update | Delete |
|---|---|---|---|---|
| `client_users/{uid}` | `own(uid) \|\| admin()` | `accountCreate(uid, 'client') \|\| admin()` | `accountUpdate(uid) \|\| admin()` | `admin()` |
| `owner_users/{uid}` | `own(uid) \|\| admin()` | `accountCreate(uid, 'owner') \|\| admin()` | `accountUpdate(uid) \|\| admin()` | `admin()` |
| `admin_users/{uid}` | `own(uid) \|\| admin()` | `admin()` | `admin()` | `admin()` |
| `matching_profiles/{uid}` | `own(uid)` | `own(uid) && active() && profile(...)` | `own(uid) && active() && profile(...)` | `own(uid)` |
| `owner_properties/{id}` | `own(ownerUid) \|\| admin()` | `active() && own(ownerUid)` + schema | `active() && own(ownerUid)` + immutable `ownerUid` | Denied (`false`) |
| `listings/{id}` | `status == 'approved' \|\| own(authorUid) \|\| admin()` | `active() && own(authorUid)` + `status == 'pending'` + schema | Author (`pending` reset) or `admin()` (`approved`/`rejected` on `pending`) | `admin()` |
| `listing_import_sources/{id}` | `own(ownerUid) \|\| admin()` | `admin()` | Denied | Denied |
| `listing_reviews/{id}` | `admin()` | `admin()` + `getAfter()` status sync | Denied | Denied |
| `blocks/{id}` | Blocker or blocked | `active() && own(blockerUid)` + non-empty, non-self `blockedUid` | Denied | `own(blockerUid)` |
| `conversations/{id}` | `request.auth.uid in participants` | Denied (server callable `startConversation`) | Denied (server callable `sendMessage`) | Denied |
| `conversations/{id}/messages/{mid}` | Conversation participants | Denied (server callable `sendMessage`) | Denied | Denied |
| `seatRequests/{id}` | `requesterUid` or `ownerUid` | Denied (server callable `requestSeat`) | `requesterUid` can cancel while `pending` | Denied |
| `reports/{id}` | `admin()` | Denied (server callable `submitReport`) | `admin()` resolve `open` → `resolved` | Denied |
| `identityVerifications/{uid}` | `own(uid) \|\| admin()` | Denied (server callable `submitIdentity`) | `admin()` review (`pending` → `verified`/`rejected`) | Denied |
| `verifiedUsers/{uid}` | Public (`true`, badge only) | `admin()` | `admin()` | `admin()` |
| `notifications/{id}` | `recipientUid == request.auth.uid` | Denied (server trigger/helper) | Recipient sets `read: true` only | Denied |
| `pushTokens/{token}` | `resource.data.uid == request.auth.uid` | `active() && own(uid)` + token size | `active() && own(uid)` + token size | `resource.data.uid == request.auth.uid` |
| `universities/{id}` | Public (`true`) | `admin()` + Bangladesh bounds | `admin()` + Bangladesh bounds | `admin()` |
| `requests/{id}` | `admin() \|\| own(requesterUid)` | `active() && own(requesterUid)` + `area`/`budget` validation | Denied | `admin() \|\| own(requesterUid)` |
| `rateLimits/{id}`, `aiUsage/{id}`, unmatched paths | Denied (`false`) | Denied (`false`) | Denied (`false`) | Denied (`false`) |

Admin authorization across all rules uses Firebase Auth custom claims (`request.auth.token.admin == true && !suspendedIn('admin_users')`), never client-side role fields.

---

## 2. Vulnerabilities Discovered & Security Improvements Made

1. **Explicit Catch-All Deny Fallback Added (`firestore.rules`)**
   - Verified all 19 intended collection/subcollection paths are explicitly matched (`rateLimits` and `aiUsage` are Admin-SDK-only).
   - Added `match /{document=**} { allow read, write: if false; }` at the end of `match /databases/{database}/documents`.

2. **Prevented Self-Blocking & Empty Target in `blocks/{id}` (`firestore.rules`)**
   - Previously `blockedUid` only checked `is string`. Added `request.resource.data.blockedUid.size() > 0 && request.resource.data.blockedUid != request.auth.uid`.

3. **Hardened `identityVerifications/{uid}` Admin Review (`firestore.rules`)**
   - Previously an admin review update could overwrite `storagePath` with an arbitrary string and did not enforce `reviewedAt == request.time` or `reason` length.
   - Kept `storagePath` deletion compatibility (`deleteField()` used by `decideVerification` in `shared/src/moderation/moderation-store.ts`), while preventing `storagePath` from being changed to another path (`!('storagePath' in request.resource.data) || request.resource.data.storagePath == resource.data.storagePath`), enforcing `reviewedAt == request.time`, and capping `reason` at 1000 chars.

4. **Bounded Optional Listing Arrays (`firestore.rules`)**
   - Added lightweight checks in `optionalListingFields(d)` for `photos` (`<= 8`), `photoHashes` (`<= 8`), and `nearbyUniversities` (`<= 10`) without exceeding Firestore's 1,000-expression evaluation limit.

5. **Validated `requests/{id}` Optional Fields (`firestore.rules`)**
   - Added validation matching `RequestData` (`shared/src/db.ts`): `area` (`<= 120` chars) and `budget` (`null` or `0 <= budget <= 1,000,000`).

6. **Composite Index Added (`firestore.indexes.json`, earlier in audit)**
   - Added `(listingId ASC, requesterUid ASC, status ASC)` on `seatRequests` for `placeSeatRequest` in `functions/src/messaging/callables.ts`.

---

## 3. Files Changed

- [`firestore.rules`](../firestore.rules) — Minimal, targeted hardening on `optionalListingFields`, `blocks`, `identityVerifications`, `requests`, and catch-all deny rule.
- [`tools/rules.test.mjs`](../tools/rules.test.mjs) — Added positive & negative tests for `blocks`, `identityVerifications`, `listings.photos`, `requests`, and `rateLimits`/`aiUsage`.
- [`docs/FIRESTORE_SECURITY_AUDIT.md`](FIRESTORE_SECURITY_AUDIT.md) — This security audit report.

---

## 4. Test Results

| Test Suite | Command | Result |
|---|---|---|
| **Root Unit Tests** | `npm run test:matching` | ✅ **67 / 67 passed** |
| **Cloud Functions Check** | `npm --prefix functions run check` | ✅ **32 / 32 passed** + `typecheck` + `format:check` |
| **Frontend Typecheck** | `npm run typecheck` | ✅ **Passed** (`shared`, `client`, `owner`, `admin`) |
| **Firestore Security Rules Tests** | `npm --prefix tools run test:rules` | ⚠️ **Blocked in sandbox** (`EPERM` accessing `~/.config/configstore/firebase-tools.json`). Must be run in your local terminal (with Java 21+) before deploying. |

---

## 5. Remaining Security Considerations

- **Rules Expression Budget on `listings`:** `optionalListingFields(d)` caps array sizes (`photos <= 8`, `photoHashes <= 8`, `nearbyUniversities <= 10`) rather than iterating every element, because Firestore limits rules to 1,000 evaluated expressions per request. Individual photo MIME/size/path constraints are enforced in `storage.rules`.
- **App Check Enforcement:** `ENFORCE_APP_CHECK=true` is not yet enabled on Cloud Functions until `VITE_RECAPTCHA_SITE_KEY` is configured across all three frontends.
- **Emulator Verification Required:** Run `npm --prefix tools run test:rules` locally to execute all existing + newly added security rules tests against the Firestore Emulator before deploying.

---

## 6. Deployment Instructions (Run Locally After Reviewing Tests)

Do **not** deploy until `test:rules` passes locally:

```bash
# 1. Run Firestore security rules tests locally (requires Java 21+)
npm --prefix tools run test:rules

# 2. Authenticate and confirm project
firebase login
firebase use flatmate-bd

# 3. Deploy Firestore rules and indexes only (non-destructive)
firebase deploy --only firestore:rules,firestore:indexes
```
