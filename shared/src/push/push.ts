import { getApp } from 'firebase/app'
import { doc, serverTimestamp, setDoc } from 'firebase/firestore'
import { getMessaging, getToken, isSupported } from 'firebase/messaging'
import { getDb } from '../db'

/** Where each app serves the push service worker (see `public/firebase-messaging-sw.js`). */
export const PUSH_SW_PATH = '/firebase-messaging-sw.js'

export type PushState = 'unsupported' | 'blocked' | 'off' | 'on'

/** What the browser allows right now. `on` means permission is granted, not that a token is saved. */
export async function pushState(): Promise<PushState> {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    !('serviceWorker' in navigator) ||
    !(await isSupported().catch(() => false))
  )
    return 'unsupported'
  if (Notification.permission === 'denied') return 'blocked'
  return Notification.permission === 'granted' ? 'on' : 'off'
}

/**
 * Asks for notification permission, gets this browser's FCM token and saves it under the signed-in
 * user. Call it from a button press only: browsers ignore permission requests that do not come from
 * a user action. The VAPID key is the public Web Push certificate from the Firebase console.
 */
export async function enablePush(
  uid: string,
  vapidKey: string,
): Promise<PushState> {
  const state = await pushState()
  if (state === 'unsupported' || state === 'blocked') return state
  if ((await Notification.requestPermission()) !== 'granted')
    return Notification.permission === 'denied' ? 'blocked' : 'off'
  const registration = await navigator.serviceWorker.register(PUSH_SW_PATH)
  const token = await getToken(getMessaging(getApp()), {
    vapidKey,
    serviceWorkerRegistration: registration,
  })
  if (!token) return 'off'
  // The token is the document id, so saving twice from one browser does not add a second copy.
  await setDoc(doc(getDb(), 'pushTokens', token), {
    uid,
    token,
    createdAt: serverTimestamp(),
  })
  return 'on'
}
