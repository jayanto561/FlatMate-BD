# Deploy FlatMate BD to Vercel

Deploy three Vercel projects from this same repository. Each portal has its own `vercel.json`, build, URL, and Firebase login session. All three use the existing `flatmate-bd` Firebase project and database. Deployment does not import, reset, or delete listings. Image uploads are disabled; illustrative listing photos remain in use. Firebase Storage and its bucket are not required.

## Local release build

Use Node.js 24 (`nvm use` reads `.nvmrc`). From the repository root:

```sh
npm run setup:ci
npm run deploy:check
npm --prefix tools ci
npm --prefix tools run test:rules
```

`setup:ci` installs the four frontend packages from their committed lockfiles. `deploy:check` validates production Firebase configuration, runs matching/property tests, checks types/lint/formatting, builds all portals, and verifies output assets and deployment configuration. Rules tests require Java and use an isolated emulator, not the live database.

Production output is `client/dist`, `owner/dist`, and `admin/dist`. Commit source, configuration and lockfiles to your Git provider; leave generated output, `.env` files, `.vercel` identities and service-account credentials out of Git. Build-time Firebase web configuration is public browser configuration. Administrator private keys and account passwords must never be put in `VITE_*` variables or uploaded to Vercel.

## Create the three Vercel projects

Import the same Git repository three times with these settings:

| Suggested project name | Root Directory | Framework | Node.js |
| ---------------------- | -------------- | --------- | ------- |
| `flatmate-bd-client`   | `client`       | Vite      | 24.x    |
| `flatmate-bd-owner`    | `owner`        | Vite      | 24.x    |
| `flatmate-bd-admin`    | `admin`        | Vite      | 24.x    |

Enable **Include source files outside of the Root Directory in the Build Step** under the Root Directory settings for each project. This is necessary because every portal imports `../shared/src`, and the prebuild check lives in `../scripts`.

Each portal's `vercel.json` supplies these settings automatically:

- Install: `npm ci --include=dev && npm --prefix ../shared ci --include=dev`
- Build: `npm run build`
- Output: `dist`

Keep these commands from the configuration; do not replace the install command with only `npm install`, which would omit shared dependencies. SPA rewrites support refreshing `/matches`, `/profile`, and individual listing URLs. Hashed assets are cached, basic response headers are set, and owner/admin pages request exclusion from search indexes. Search exclusion does not replace Firebase authorization.

## Set environment variables before deploying

In each Vercel project, add the following values from the corresponding local app `.env` or from Firebase Console → Project settings → Your apps → Web app configuration. Use the same Firebase project for all portals. Set the variables for Production; also set Preview if you intend to test authenticated preview deployments.

```dotenv
VITE_APP_NAME=FlatMate BD
VITE_FIREBASE_API_KEY=your_firebase_web_api_key
VITE_FIREBASE_AUTH_DOMAIN=flatmate-bd.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=flatmate-bd
VITE_FIREBASE_APP_ID=your_firebase_web_app_id
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
```

`VITE_FIREBASE_STORAGE_BUCKET` is optional and may be left unset. Do not add a service-account JSON, administrator password, or Firebase Admin SDK environment variables. A missing required Firebase variable stops the build with its name, without printing its value. Vite embeds configuration at build time: redeploy after changing it.

Deploy each Vercel project and retain its actual production hostname; suggested project names are not guaranteed to be available.

## Connect production sign-in and Firestore

In Firebase Console → Authentication → Settings → Authorized domains, add each actual Vercel production hostname, without `https://` or a path. Add custom domains here too if you use them. For Google login, enable the Google provider under Authentication → Sign-in method. Preserve the existing Firebase `authDomain` unless you have deliberately configured a custom Firebase authentication domain. If the Firebase web API key has HTTP referrer restrictions, add the deployed frontend domains to its allowed referrers as well.

Preview URLs change between deployments; authorize only the preview hostnames you actually need, or test using stable staging domains. Preview projects configured with production Firebase use the real database; their writes affect real records.

Publish the current **entire** `firestore.rules` file through Firebase Console → Firestore Database → Rules → Publish, or use the authenticated CLI from the repository root:

```sh
npm --prefix tools exec -- firebase login
npm --prefix tools exec -- firebase deploy --only firestore:rules --project flatmate-bd
```

Vercel does not publish Firebase rules. There are no new Storage rules or buckets to configure. The administrator must have the existing `admin: true` custom claim; see [Firebase setup](firebase-setup.md). Sign out and sign in again after changing a claim. Keep the existing owner and administrator accounts.

## Verify the deployed release

1. Open the client URL in a signed-out browser. Confirm the approved listing feed and default photos load. Open an individual post directly and refresh its URL.
2. Sign in to the client with Google. Save preferences, refresh, and check that saved values and matches persist.
3. Sign in to the existing owner account on the owner URL. Confirm its existing properties and 40 imported posts remain visible. Check that room/apartment fields, vacancy counts, and smoking requirements load correctly.
4. To verify publication, submit a clearly identified test listing under the owner account. Confirm it is pending and absent from the public feed. Approve it from the administrator's Live listings screen, confirm it appears publicly, then use the admin delete action to remove the test listing after verification. Editing an existing approved listing returns it to review, so use a test record for this check.
5. Confirm signing in with an ordinary user does not grant access to admin tools. Confirm each portal's account menu works and no photo-upload action appears.

Services, owner Requests, and the older admin sample submission categories remain demonstrations. Messaging, booking, payments and image uploads are not implemented. This release deploys the working listing, property, matching, account and moderation features; it does not turn the sample screens into live services.

## Updating and rollback

After connecting Git, pushes to the configured production branch trigger builds for the linked projects. Keep each project's Root Directory and Firebase configuration unchanged. Deploy all three portals for changes to shared schemas or forms, and publish corresponding rules separately. For a frontend rollback use the previous Vercel production deployment; check rule/schema compatibility first. A frontend rollback does not roll back Firestore data or rules.

References: [Vercel monorepos](https://vercel.com/docs/monorepos/monorepo-faq), [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json), [Firebase authorized domains](https://firebase.google.com/docs/auth/web/google-signin).
