# FlatMate BD final-lab demo environment

The final-lab fixture is synthetic and is designed for the Firebase Emulator Suite project `demo-flatmate-bd`. The loader refuses hosted Firebase endpoints and writes only deterministic `demo-*` documents. It does not clear a database. The existing `.demo-data/matching.json` fixture remains unchanged.

## Generate and load

Run these commands from the repository root. The generator leaves an identical existing fixture untouched and refuses to replace different content; add `--force` only when you intend to replace this generated file.

```sh
npm run demo:generate
npm run demo:dry-run
npm run emulators
```

Keep the emulator command running. In another terminal, load or refresh the fixture:

```sh
GCLOUD_PROJECT=demo-flatmate-bd FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 npm run demo:seed
```

Verify Auth/Firestore links, geohash results, matching scores and the duplicate-request callable:

```sh
GCLOUD_PROJECT=demo-flatmate-bd FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 npm run demo:verify:emulator
```

The seed is idempotent: it updates the fixture's exact UIDs and document IDs. It leaves unrelated emulator records in place. To reset only this fixture:

```sh
GCLOUD_PROJECT=demo-flatmate-bd FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 FIREBASE_STORAGE_EMULATOR_HOST=127.0.0.1:9199 npm run demo:clean
```

The cleanup command targets the exact demo Auth UIDs and fixture IDs, plus random child/workflow records whose listing, owner, requester or recipient belongs to those synthetic accounts. It removes files only under those synthetic ID folders. It does not clear an emulator or any hosted project.

## Portals and accounts

Run each portal in its own terminal with the emulator configuration below. Add `VITE_GOOGLE_MAPS_API_KEY` only if you have a Maps JavaScript API key for the map view; do not commit that key. Without it, the nearby list and search work, while the map component shows its configured no-key state.

```sh
VITE_FIREBASE_API_KEY=fake-api-key VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_PROJECT_ID=demo-flatmate-bd VITE_FIREBASE_STORAGE_BUCKET=demo-flatmate-bd.appspot.com VITE_FIREBASE_MESSAGING_SENDER_ID=0 VITE_FIREBASE_APP_ID=1:0:web:0 VITE_USE_EMULATORS=true npm --prefix client run dev -- --port 4173
VITE_FIREBASE_API_KEY=fake-api-key VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_PROJECT_ID=demo-flatmate-bd VITE_FIREBASE_STORAGE_BUCKET=demo-flatmate-bd.appspot.com VITE_FIREBASE_MESSAGING_SENDER_ID=0 VITE_FIREBASE_APP_ID=1:0:web:0 VITE_USE_EMULATORS=true npm --prefix owner run dev -- --port 5174
VITE_FIREBASE_API_KEY=fake-api-key VITE_FIREBASE_AUTH_DOMAIN=localhost VITE_FIREBASE_PROJECT_ID=demo-flatmate-bd VITE_FIREBASE_STORAGE_BUCKET=demo-flatmate-bd.appspot.com VITE_FIREBASE_MESSAGING_SENDER_ID=0 VITE_FIREBASE_APP_ID=1:0:web:0 VITE_USE_EMULATORS=true npm --prefix admin run dev -- --port 5175
```

- Client portal: <http://localhost:4173>
- Owner portal: <http://localhost:5174>
- Admin portal: <http://localhost:5175>
- Demo clients: `client01@demo.flatmate.test` through `client10@demo.flatmate.test`
- Demo owners: `owner01@demo.flatmate.test` through `owner05@demo.flatmate.test`
- Demo administrator: `admin@demo.flatmate.test`
- Emulator-only password for all accounts: `FlatMateDemo-2027`

Client and owner sign in through their emulator test-sign-in form. Admin signs in through the existing email/password gate. Its `admin` custom claim is provisioned only in the Auth emulator by the trusted Admin SDK seed path. Never use these demo credentials against a hosted Firebase project.

## Fixture contents

| Records                        |                                                                              Count | Notes                                                                                                                                                                       |
| ------------------------------ | ---------------------------------------------------------------------------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client profiles and Auth users |                                                                                 10 | Student profiles with varied budgets, areas, habits, preferences and one suspended account                                                                                  |
| Owner profiles and Auth users  |                                                                                  5 | Five linked property owners                                                                                                                                                 |
| Admin                          |                                                                                  1 | Custom claim and `admin_users` document in local emulator only                                                                                                              |
| Owner properties               |                                                                                  5 | Each owned by its matching synthetic owner                                                                                                                                  |
| Listings                       |                                                                                 30 | Ashulia, Savar, Dhanmondi, Mirpur and Uttara; 10 Ashulia pins; room, apartment and roommate posts; after the seeded edit/re-approval: 24 approved, 4 pending and 2 rejected |
| Universities                   |                                                                                  5 | Daffodil International University and four Dhaka/Savar campuses, with campus points from the repository's university seed data                                              |
| Seat requests                  |                                                                                  4 | Pending, accepted, declined and released; duplicate pending request is already present                                                                                      |
| Conversations / messages       |                                                                              2 / 4 | Participant UIDs link to seeded clients, owners and listings                                                                                                                |
| Seeded notifications           |                                                                                  3 | Read and unread request/message examples; the local Functions emulator also creates notifications for the seeded messages and requests                                      |
| Moderation                     | 2 reports, 27 review history docs, 1 pending ID request, 1 verified badge, 1 block | All explicitly DEMO; ID preview says it contains no personal information                                                                                                    |

The first profile has eligible high, medium and low compatibility examples generated from preferences and listing data. The app's `matchListing` engine computes all displayed scores; the seed contains no score fields. The first ten listings are approved DIU-area pins within 5 km; after the synthetic re-approval, 14 approved listings are beyond 5 km. The loader computes precision-6 geohashes with `shared/src/geo/geohash.ts`, matching the app query. A few listings intentionally have null utilities or zero seats so the matching engine excludes them.

## Manual test checklist (MT-01 to MT-31)

Run these against the three local portals and the demo accounts above. These are test steps and expected outcomes, not claims that the steps have already been performed.

| ID    | Steps                                                                                  | Expected result                                                                                 |
| ----- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| MT-01 | Open Client signed out; browse listings.                                               | Public approved DEMO posts load; pending and rejected posts are hidden.                         |
| MT-02 | Sign in as client01; refresh.                                                          | Auth session remains and profile is visible under client users.                                 |
| MT-03 | Sign out and try an incorrect password.                                                | User stays signed out and sees an authentication error.                                         |
| MT-04 | Open Admin signed out; sign in as client01.                                            | Admin guard rejects the non-admin claim and returns to sign-in.                                 |
| MT-05 | Sign in to Admin as `admin@demo.flatmate.test`.                                        | Admin custom claim unlocks the portal and all admin sections.                                   |
| MT-06 | In Owner, sign in as owner01; open Property details.                                   | Only owner01's synthetic property appears and can be edited.                                    |
| MT-07 | Open Owner Live listings.                                                              | Owner01 sees their linked units/listings and synthetic room photos.                             |
| MT-08 | In Client, open any listing marked DEMO.                                               | Listing detail, rent, utilities, deposit, seats, amenities and photo render.                    |
| MT-09 | In Owner, submit a valid new room listing.                                             | Listing is saved as pending and does not appear in public browse.                               |
| MT-10 | Submit an owner listing without a property/unit link.                                  | Validation blocks save with a clear prompt.                                                     |
| MT-11 | Admin Live listings: inspect pending queue and reject one with a reason.               | Rejection is saved and appears in listing history with reviewer and reason.                     |
| MT-12 | Admin: approve a complete pending listing.                                             | Listing becomes public and searchable.                                                          |
| MT-13 | Admin Listing history: inspect demo-listing-21.                                        | Synthetic reject/edit/re-approve history is present and current version is approved.            |
| MT-14 | Client browse filters: select Ashulia and then other areas.                            | Relevant approved DEMO posts filter by area.                                                    |
| MT-15 | Set client01 university to DIU and use “Near my university (5 km)”.                    | Nearby eligible pins appear; distant Savar/Dhaka pins do not.                                   |
| MT-16 | Open nearby listing detail with Maps key configured.                                   | NearbyMap displays listing/university pins and 5 km radius; without key, no-key state is shown. |
| MT-17 | Open For You as client01 with saved profile.                                           | Scores are computed from preferences: high, medium and low examples order by actual score.      |
| MT-18 | Compare null-utilities and zero-seat listings in For You.                              | Both are excluded by hard matching eligibility.                                                 |
| MT-19 | Switch English/Bangla and revisit browse/matching.                                     | Labels change while listing/profile records remain the same.                                    |
| MT-20 | Submit a seat request to demo-listing-01 as client01.                                  | Existing pending duplicate is rejected with duplicate-request feedback.                         |
| MT-21 | Owner01 opens Requests and accepts the pending demo request.                           | Pending becomes accepted and available seats decrease transactionally.                          |
| MT-22 | Review demo-listing-03 and demo-listing-04 request histories.                          | Declined leaves seats unchanged; released restores seats and status is shown.                   |
| MT-23 | Client02 attempts a second request for listing02 after its accepted request.           | App allows a new request only if remaining seat count permits; accepted request is not pending. |
| MT-24 | Open Messages as client01 and owner01; exchange a message.                             | Same thread updates for both participants; message content is visible only in thread.           |
| MT-25 | Open Notifications on owner01 and client01.                                            | Seeded read/unread notifications display; mark-read affects recipient's item only.              |
| MT-26 | Open client03/owner03 conversation path and try starting a new thread.                 | Existing block scenario prevents new contact across the blocked pair.                           |
| MT-27 | Admin Moderation: open listing and user reports.                                       | Two clearly marked synthetic open reports appear and can be resolved.                           |
| MT-28 | Admin Moderation: open ID reviews and preview the image.                               | Preview is labeled synthetic and contains no personal information; review action is available.  |
| MT-29 | Admin Users: inspect client, owner and admin tabs; suspend/resume a demo account.      | Correct synthetic users show with role/status; status change updates the chosen record.         |
| MT-30 | Admin Universities: inspect DIU and other seed records; create/edit a demo university. | Campus coordinates and active state are displayed and admin changes save.                       |
| MT-31 | Resize Client, Owner and Admin to phone and desktop widths; navigate key pages.        | Layout remains usable without clipped controls or horizontal overflow.                          |

## Screenshot checklist (S-01 to S-21)

Capture real screenshots from the running emulator UI for the report. Do not use generated or seeded records as evidence that an action was successfully tested.

| ID   | Capture                                                      |
| ---- | ------------------------------------------------------------ |
| S-01 | Client public listing feed showing DEMO labels               |
| S-02 | Client emulator test sign-in form and signed-in profile      |
| S-03 | Admin non-admin role guard error                             |
| S-04 | Admin dashboard after administrator sign-in                  |
| S-05 | Owner property details linked to owner01                     |
| S-06 | Owner live listings and illustrative room photo              |
| S-07 | Listing detail with cost, utilities, seats and amenities     |
| S-08 | Client listing creation or validation result                 |
| S-09 | Admin pending moderation queue                               |
| S-10 | Admin rejection reason and resulting history                 |
| S-11 | Approved listing visible in Client feed                      |
| S-12 | DIU nearby filter showing eligible result list               |
| S-13 | NearbyMap pins and radius, if Maps key is configured         |
| S-14 | For You page with computed high/medium/low scores            |
| S-15 | Ineligible listing exclusion or explanation                  |
| S-16 | Bangla language view                                         |
| S-17 | Owner seat-request queue and accept action result            |
| S-18 | Declined/released request outcomes and seat counts           |
| S-19 | Client/Owner conversation and notification panel             |
| S-20 | Admin reports, synthetic identity preview and verified badge |
| S-21 | Admin users/universities and mobile responsive view          |

## Automated suites and verification

```sh
npm run test:matching
npm --prefix functions test
npm --prefix tools run test:rules
npm --prefix client run e2e
npm run typecheck
npm run build
```

`test:rules` starts a temporary local Firestore emulator and clears that test emulator between test cases. E2E uses the local Auth/Firestore/Storage/Functions emulators and the Playwright browser; its setup is scoped to its two E2E accounts and `room-e2e` workflows, so it preserves the lab fixture.

## Verification results (2026-12-11)

| Check                                                  | Result       | Evidence                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Demo generator dry run and fixture validation          | PASS         | 10 profiles, 5 owners, 30 listings; geohash-cover search found 10 nearby and 13 generated distant pins; computed scores high 96, medium 66, low 36; null-utility and zero-seat cases excluded                                                                                        |
| Emulator seed, repeat seed and targeted cleanup        | PASS         | 16 deterministic Auth users and custom admin claim verified; property/listing links, geohashes, 5 campuses, 4 request states, conversations/messages checked; duplicate `requestSeat` callable returned expected `FAILED_PRECONDITION`; final fixture reloaded after automated tests |
| Matching/geography/property/photo/i18n/migration tests | PASS         | `npm run test:matching`: 67 passed                                                                                                                                                                                                                                                   |
| Cloud Functions unit tests                             | PASS         | `npm --prefix functions test`: 32 passed                                                                                                                                                                                                                                             |
| Firestore security rules tests                         | FAIL         | `npm --prefix tools run test:rules`: 30 passed, 9 failed. Failed cases are listing approval/edit/property-link/apartment/smoking/occupancy/import flows; Firestore reports the 1,000-expression evaluation limit in the existing listing rules. Rules were not weakened or changed.  |
| Playwright E2E                                         | PASS         | `npm --prefix client run e2e`: 5 passed, including smoke, language and full seat/message/owner-decision flow                                                                                                                                                                         |
| TypeScript                                             | PASS         | `npm run typecheck`: all four app/shared projects passed                                                                                                                                                                                                                             |
| Production builds                                      | PASS         | `npm run build`: Client, Owner and Admin bundles built. Existing large-chunk/dynamic-import notices remain.                                                                                                                                                                          |
| Manual MT-01–MT-31 and report screenshots              | NOT EXECUTED | Checklist is provided above; no UI screenshots or manual outcomes were fabricated.                                                                                                                                                                                                   |
| Interactive map pins                                   | BLOCKED      | The Apps have no `VITE_GOOGLE_MAPS_API_KEY` configured. Geohashes, campus coordinates and nearby listing data are verified; the map itself needs a valid local Maps JavaScript key to render.                                                                                        |
