# Firebase setup for matching

The matching feature uses the existing Firebase project. All three apps must use the same `VITE_FIREBASE_*` configuration. No Python server or paid AI API is needed.

## Publish the rules

Replace the entire rules document in Firebase Console → Firestore Database → Rules with the repository's `firestore.rules`, then click Publish. Do not append it to the previous permissive rules: overlapping allow statements grant access if either statement succeeds.

Alternatively, after installing the tooling and authenticating the Firebase CLI:

```sh
npm --prefix tools ci
npm --prefix tools exec -- firebase login
npm --prefix tools exec -- firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
```

Publish rules and release the three app builds together. Old app versions cannot publish listings using the new schema. Existing records are not deleted or migrated. Old listings without `matchingVersion: 1` are excluded from the new feed; recreate them using the live listing form. Review any previously public personal data separately: tightening rules does not undo earlier exposure.

The rules provide:

- Private `matching_profiles/{uid}` documents readable only by their owner.
- Account records accessible to their owner and administrators; users cannot change their own role or suspension status.
- Public reads of approved listings only; authors can also read their own pending/rejected listings.
- Listing submissions and edits by their author, with schema validation and mandatory pending status.
- Approval and rejection by authenticated users with the trusted `admin` custom claim. Rejections require a reason.
- Administrator-only review records; suspended accounts cannot publish rooms or save matching profiles.

There are no required composite indexes for the current queries. Collections are created automatically on the first successful write. Google sign-in must be enabled under Authentication → Sign-in method, with your deployed domains listed under Authorized domains.

## Grant administrator access

Administrator access now depends on `admin: true` in the Firebase Auth token. An email hardcoded in the frontend or a Firestore `role: admin` field does not grant it. This follows Firebase's [custom claims guidance](https://firebase.google.com/docs/auth/admin/custom-claims).

1. Find your account UID under Firebase Console → Authentication → Users. Create/sign in to the account first if necessary.
2. In a trusted terminal, install the tools with `npm --prefix tools ci` (or `npm --prefix tools install` if no lockfile exists).
3. Configure Application Default Credentials for an identity authorized to manage Firebase Authentication in the target project. For a local administrator with Google Cloud CLI installed, run `gcloud auth application-default login`. Do not put administrator credentials in frontend environment files or source control.
4. Grant the claim:

```sh
npm --prefix tools run admin -- YOUR_PROJECT_ID YOUR_FIREBASE_AUTH_UID grant
```

5. Sign out and sign in again in the admin app. Open **Live listings** to approve submitted rooms.

The utility preserves other custom claims. To remove the claim, replace `grant` with `revoke`, then refresh the user's session. Changing a role label in the Users interface only changes profile metadata, not Firebase privileges.

## Check the workflow

1. Sign in to the client app and open Preferences. Save an area, total monthly budget and living preferences.
2. Sign in to the owner app, open Live listings, and submit a room with availability dates, rent and utilities. The existing Property details, Rooms, Services and Requests tabs remain local demonstrations.
3. In the admin app, approve it under Live listings. The older submission categories remain demonstrations; the Users section is live.
4. The room appears automatically in the client feed. My matches excludes rooms outside hard constraints and ranks the remaining rooms.
5. Edit the listing from its author's live listing form. It returns to pending and disappears from public results until approved again.

The sample-data toggle shows fictional fixtures only. `npm run data:generate` creates 5,000 fictional profiles and 2,000 fictional listings locally in `.demo-data/matching.json`; it never uploads records or creates Authentication users. Do not import these into the production database.

## Local checks

```sh
npm run test:matching
npm run check
npm --prefix tools run test:rules
```

The last command starts an isolated Firestore emulator using `demo-flatmate-bd` and requires Java and the Firebase tooling dependencies. It does not access production. See Firebase's [rules testing documentation](https://firebase.google.com/docs/firestore/security/test-rules-emulator).
