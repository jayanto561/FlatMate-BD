# FlatMate BD

Three React + TypeScript + Vite apps, with shared Firebase authentication, Firestore helpers and deterministic room matching.

| Folder    | Purpose                                                                           | Development URL                      |
| --------- | --------------------------------------------------------------------------------- | ---------------------                |
| `client/` | Public room feed, matching preferences, recommendations, roommate posts           |https://flatmate-bd.vercel.app/       |
| `owner/`  | Multiple properties, rental inventory and live room/apartment publication         | https://owner-flatmate-bd.vercel.app/|
| `admin/`  | Live listing moderation, reports and ID reviews, universities and user management | https://admin-flatmate-bd.vercel.app/|
| `shared/` | Firebase setup, matching engine, shared forms and data access                     |                                      |
| `functions/` | Firebase Cloud Functions (`ai`, seat decisions, messaging, moderation, FCM)  | `asia-southeast1`                      |

## Start locally

Use Node.js 24 and npm. Run `npm run setup` for app dependencies, configure each app's `.env.local` from its `.env.example` with the same Firebase project, and start each app in a separate terminal:

```sh
npm run dev:client
npm run dev:owner
npm run dev:admin
```

Each app uses a fixed port. `npm run dev` starts the client. The apps import shared modules through the `@shared` alias; React is deduplicated in Vite.

## Matching

Signed-in clients save private preferences at `/profile` (**Preferences**) and view ranked recommendations at `/matches` (**For You**); `/` and `/dashboard` show all approved listings. Matching first enforces approved status, available seats, budget including utilities, location, move-in date and explicit listing eligibility. Essential conditions cannot be offset by a high score. Soft preferences use configurable weights and partial ordinal similarity. Missing answers are excluded from the score and reduce coverage. Zero applicable weights produce no percentage.

Shared-room posts can evaluate both parties' preferences and use the lower directional score. Ordinary owner rentals do not score a landlord's personal preferences. Explanations come from the scoring calculation; percentages measure preference alignment and do not predict a successful living arrangement. Religion is not collected by the new matching feature or used in ranking.

The public feed uses approved Firestore listings. The client portal displays live approved owner rentals and client roommate posts only. Owners add houses under **Property details**, then publish/edit their rooms and apartments under **Live listings** or the selected property; clients publish roommate posts at `/post`. Edits return listings to pending. Administrators approve or reject under **Live listings**, with a rejection reason and a transactional review record. Updates stream across the three apps.

## Firebase setup

**Publish `firestore.rules`, `firestore.indexes.json`, `storage.rules`, Cloud Functions (`functions/`), and grant an administrator custom claim before using live moderation.** Complete steps are in [Firebase setup](docs/firebase-setup.md) and [the integration guide](docs/INTEGRATION.md). The former email-based admin shortcut and Firestore role field no longer authorize administration.

Profiles, listings and review history persist in Firestore. Owner properties and their linked rental inventory persist in Firestore. Owner Requests shows real seat requests. Owner Services remains a labelled demonstration that is not saved. The admin sample queues have been removed. Payments are out of scope. See [the gap analysis](docs/GAP_ANALYSIS.md) for what is done, partial or not started.

## New in this release

- **Location and universities:** listings carry a Bangladesh-bounded location and a geohash. Students can see nearby universities and filter to listings within 5 km of theirs. Live location is optional and stays on the device.
- **Messaging and seat requests:** signed-in users message a poster and request one to five seats. Owners accept, decline or release requests from **Messages** in the owner app.
- **Reports, blocks and identity:** report a listing, block a person, and upload an ID for review. Approved identities get a public badge; ID photos are deleted after the decision.
- **AI assistance:** suggested preferences from a plain-language description, draft listing descriptions, and an advisory scam check for admins. The AI never decides eligibility, ranking or approval.
- **Photo uploads & duplicate checks:** owners and sharers can upload up to 8 JPEG listing photos to Firebase Storage (`storage.rules`) with client-side perceptual dHash duplicate detection.
- **Notifications and Bangla:** notifications for messages and seat decisions (plus optional FCM web push); the client app has Bangla and English.

More details: [integration guide](docs/INTEGRATION.md) · [project summary](PROJECT_SUMMARY.md) · [Firebase audit](docs/FIREBASE_INTEGRATION_AUDIT.md) · [security audit](docs/FIRESTORE_SECURITY_AUDIT.md).

## Checks and sample data

```sh
npm run test:matching
npm run check
npm run data:generate
npm --prefix functions test
npm --prefix tools run test:rules
npm --prefix client run e2e   # after npm run build
```

`check` covers TypeScript, lint, formatting and production builds. The generator creates 5,000 fictional profiles and 2,000 fictional listings in `.demo-data/matching.json`, using a fixed seed and sensible constraints. It never writes to Firebase. Use `python3 scripts/generate_matching_data.py --help` to change counts, seed or output.

For Firestore permission tests, install the optional tooling with `npm --prefix tools ci` and run `npm --prefix tools run test:rules` (Java required). Tooling also includes the trusted admin-claim utility; it is not bundled into the frontends.

Vercel deployment is configured for three projects with Root Directories `client`, `owner`, and `admin`. Each includes SPA routing, shared dependency installation and production build validation. Run `npm run deploy:check` before release. Follow the complete [Vercel deployment guide](docs/deployment.md) for environment variables, Firebase authorized domains, rule publication and release verification. The local build does not publish apps or Firebase rules.

See [requirements](docs/requirements.md) for the original scope and its evolution.
