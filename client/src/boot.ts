/**
 * Bootstrap Firebase for the client app.
 *
 * Call `boot()` once in main.tsx before rendering React.
 * After that every module can import helpers from `@shared`.
 */

import { connectEmulators, initAppCheck, initFirebase } from '@shared'
import type { FirebaseConfig } from '@shared'

function getConfig(): FirebaseConfig {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }
}

export function boot() {
  const app = initFirebase(getConfig())
  if (import.meta.env.VITE_USE_EMULATORS === 'true') connectEmulators(app)
  initAppCheck(import.meta.env.VITE_RECAPTCHA_SITE_KEY)
}
