import { connectAuthEmulator, getAuth } from 'firebase/auth'
import { connectFirestoreEmulator } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions'
import { connectStorageEmulator, getStorage } from 'firebase/storage'
import { getDb } from './db'

/**
 * Points the SDKs at local emulators. Call once in each app's boot, before any read or write,
 * and only when VITE_USE_EMULATORS=true. Ports match firebase.json.
 */
export function connectEmulators(host = '127.0.0.1'): void {
  connectAuthEmulator(getAuth(), `http://${host}:9099`, {
    disableWarnings: true,
  })
  connectFirestoreEmulator(getDb(), host, 8080)
  connectStorageEmulator(getStorage(), host, 9199)
  connectFunctionsEmulator(
    getFunctions(undefined, 'asia-southeast1'),
    host,
    5001,
  )
}
