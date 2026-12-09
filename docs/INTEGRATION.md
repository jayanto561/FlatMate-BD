# Integration guide

## Environment variables

| Where                                 | Variable                   | Purpose                                                                                                                                                                            |
| ------------------------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| client, owner, admin `.env.local`     | `VITE_FIREBASE_*`          | Firebase web config (same project for all three).                                                                                                                                  |
| client, owner, admin                  | `VITE_GOOGLE_MAPS_API_KEY` | Maps JavaScript API key (Maps, Geocoding). Restrict by HTTP referrer.                                                                                                              |
| client, owner, admin                  | `VITE_GOOGLE_MAP_ID`       | Optional map ID for advanced markers. Defaults to `DEMO_MAP_ID`.                                                                                                                   |
| client, owner, admin                  | `VITE_RECAPTCHA_SITE_KEY`  | Optional reCAPTCHA v3 site key for App Check.                                                                                                                                      |
| client                                | `VITE_FIREBASE_VAPID_KEY`  | Optional Web Push certificate (public key) from Firebase console > Project settings > Cloud Messaging. When set, the Notifications page shows a button that turns browser push on. |
| Functions secret                      | `ANTHROPIC_API_KEY`        | Set with `firebase functions:secrets:set ANTHROPIC_API_KEY`. Never put it in a `.env` file.                                                                                        |
| `functions/.env` (deployed with code) | `ENFORCE_APP_CHECK`        | `true` to require App Check on the callables (`ai`, `seatDecision`, `submitReport`, `submitIdentity`). Leave unset until the apps send tokens.                                     |

Each app's `.env.example` lists the client variables. Keep real values out of git.

## Deploy

Requires the Blaze plan (Cloud Functions, Storage). Build the functions package first, then deploy rules and functions:

```bash
npm --prefix functions ci
npm --prefix functions run build
firebase deploy --only firestore:rules,storage,functions
```

The `functions` target runs its own `predeploy` build. Check the output for the region `asia-southeast1` on each callable.

## Callables and limits

| Callable / trigger                                | Who                    | Limit                   | Notes                                                                                                               |
| ------------------------------------------------- | ---------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `ai`                                              | signed-in users        | 30 requests a day (UTC) | Tasks: `parsePreferences`, `listingDescription`, `explainMatch`, `scamCheck` (admins). Input up to 6000 characters. |
| `seatDecision`                                    | the listing poster     | none                    | Accept, decline or release a seat request in one transaction.                                                       |
| `submitReport`                                    | signed-in users        | 20 reports a day        | Targets must exist (listing) and use allowed reasons. Details up to 500 characters.                                 |
| `sendMessage`                                     | signed-in participants | 200 messages a day      | Thread participants only, not across a block. 1–1000 characters.                                                    |
| `requestSeat`                                     | signed-in users        | 20 requests a day       | Approved listing, not your own, enough seats, one pending request per listing. 1–5 seats.                           |
| `startConversation`                               | signed-in users        | 30 new threads a day    | Approved listing, not your own. Opening an existing thread does not use the limit. Blocks checked both ways.        |
| `submitIdentity`                                  | signed-in users        | 3 submissions a day     | The ID photo must already be in the caller's `idVerifications/{uid}/` folder.                                       |
| Triggers `notifyOnMessage`, `notifyOnSeatRequest` | server                 | none                    | Write notifications.                                                                                                |

Client-side limits: messages 1000 characters, seat requests 1–5 seats, listing photos 8 (JPEG 3 MB after resize), ID photos JPEG or PNG under 5 MB.

## Data model (new collections)

| Collection                          | Written by                                            | Read by                                                |
| ----------------------------------- | ----------------------------------------------------- | ------------------------------------------------------ |
| `universities`                      | admin (seed fallback in app)                          | everyone                                               |
| `conversations/{id}` and `messages` | server (`startConversation`, `sendMessage`)           | participants                                           |
| `seatRequests/{id}`                 | server (`requestSeat`, decisions); requester (cancel) | requester, poster                                      |
| `blocks/{blocker_blocked}`          | blocker                                               | blocker and blocked                                    |
| `reports/{id}`                      | server                                                | admins                                                 |
| `identityVerifications/{uid}`       | server (submit); admins (decide)                      | owner, admins                                          |
| `verifiedUsers/{uid}`               | admins                                                | everyone (badge only)                                  |
| `notifications/{id}`                | server                                                | recipient (mark read)                                  |
| `pushTokens/{token}`                | the signed-in user (their own browser token)          | that user; server (to send, and to delete dead tokens) |
| `rateLimits/{uid}_{kind}_{day}`     | server                                                | no one (rules deny)                                    |
| `aiUsage/{uid}_{day}`               | server                                                | no one (rules deny)                                    |

Storage: `listings/{uid}/{listingId}/{uuid}.jpg` is public read, owner write. `idVerifications/{uid}/{file}` is private: owner create, admin read and delete.

## Push notifications (FCM)

1. Firebase console > Project settings > Cloud Messaging > Web Push certificates: generate a key pair and put the public key in `VITE_FIREBASE_VAPID_KEY` for the client.
2. Deploy rules and functions. `writeNotification` sends each in-app notification to the recipient's saved browser tokens as well, and removes tokens FCM reports as gone.
3. A signed-in person opens Notifications and presses the push button once per browser. The browser asks for permission; the token is saved in `pushTokens`.

The service worker is `client/public/firebase-messaging-sw.js`. Push needs HTTPS (or localhost) and does not work in the emulators, so it has not been tested end to end: test it on the deployed site with a real key. The owner and admin apps have no push button yet.

## Operations

- **Rules tests:** `npm --prefix tools run test:rules` (needs Java 21+ for the current firebase-tools).
- **Unit tests:** `npm run test:matching` and `npm --prefix functions test`.
- **Migration:** `node tools/migrate-legacy-listings.mjs --project <id>` (dry run). Add `--apply` only after reading the output. Idempotent.
- **Admin claim:** administrators need the `admin` custom claim (see [firebase-setup](firebase-setup.md)). Storage admin reads depend on the same claim.
- **Google Maps quotas:** Geocoding and Maps JavaScript calls are billed. The apps load Maps only when a map or picker is opened.

## Troubleshooting

- `Unable to evaluate the expression ... maximum of 1000` in the emulator log: a rule hit its evaluation cap. Denied writes are deliberate for the case under test; if a legitimate write is denied, split the listing rule.
- AI returns "AI is not configured": the `ANTHROPIC_API_KEY` secret is not set for the deployed function.
- Functions in the wrong region: check the `region` on the callable and in `httpsCallable(getFunctions(undefined, 'asia-southeast1'), ...)`.

## Local emulators and E2E

- Set `VITE_USE_EMULATORS=true` in an app's `.env.local` to connect its SDKs to the local Auth (9099), Firestore (8080), Storage (9199) and Functions (5001) emulators. Only then does the apps show the **test sign-in** email form. Production builds leave this unset, so sign-in stays Google-only.
- Run the seat-flow and smoke tests with `npm --prefix client run e2e`. The command builds the functions, starts the emulators and the client (4173) and owner (5174) dev servers, seeds two test accounts and one approved room, then runs Playwright. The emulators need Java 21 or newer.
- If a run is interrupted, a Firestore emulator can keep port 8080 busy. Stop it with `pkill -f cloud-firestore-emulator` before retrying.
