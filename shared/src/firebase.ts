/**
 * Shared Firebase initialisation.
 *
 * Every sub-app (client, owner, admin) imports from here so there is
 * exactly one Firebase app instance across the whole mono-repo.
 *
 * The config values are read from VITE_FIREBASE_* env-vars that each
 * Vite app exposes via `import.meta.env`.
 */

import { initializeApp, getApps, getApp } from 'firebase/app'
import type { FirebaseApp } from 'firebase/app'

export interface FirebaseConfig {
  apiKey: string
  authDomain: string
  projectId: string
  storageBucket: string
  messagingSenderId: string
  appId: string
}

/**
 * Build a FirebaseConfig from the VITE_FIREBASE_* env-vars that
 * Vite injects at build time.  Call this once in each sub-app's
 * bootstrap and pass the result to `initFirebase()`.
 */
export function configFromEnv(): FirebaseConfig {
  // `import.meta.env` is only available inside each Vite app,
  // so the sub-app reads the vars and passes them here.
  throw new Error(
    'configFromEnv() must not be called from the shared package. ' +
      'Use getConfigFromViteEnv() in each sub-app instead.',
  )
}

/**
 * Initialise (or return the existing) Firebase app singleton.
 */
export function initFirebase(config: FirebaseConfig): FirebaseApp {
  if (getApps().length) return getApp()
  return initializeApp(config)
}
