import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { connectStorageEmulator, getStorage } from 'firebase/storage'
import { getApp, type FirebaseApp } from 'firebase/app'
import { getDb } from './db'

const connectedApps = new WeakSet<FirebaseApp>()

/**
 * Points the SDKs at local emulators. Call once in each app's boot, before any read or write,
 * and only when VITE_USE_EMULATORS=true. Ports match firebase.json.
 */
export function connectEmulators(
  app: FirebaseApp = getApp(),
  host = '127.0.0.1',
): void {
  if (connectedApps.has(app)) return
  connectedApps.add(app)

  connectAuthEmulator(getAuth(app), `http://${host}:9099`, {
    disableWarnings: true,
  })
  connectFirestoreEmulator(getDb(app), host, 8080)
  connectStorageEmulator(getStorage(app), host, 9199)
  connectFunctionsEmulator(getFunctions(app, 'asia-southeast1'), host, 5001)
}
