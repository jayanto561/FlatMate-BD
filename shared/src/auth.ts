/**
 * Shared Firebase Authentication helpers.
 *
 * Provides Google sign-in, sign-out, and an auth-state listener
 * that every sub-app can use.
 */

import {
  getAuth,
  signInWithPopup,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth'
import type { Auth, User } from 'firebase/auth'

let authInstance: Auth | null = null

/** Get (or create) the shared Auth instance. */
export function getAuthInstance(): Auth {
  if (!authInstance) authInstance = getAuth()
  return authInstance
}

const googleProvider = new GoogleAuthProvider()

/** Sign in with a Google popup. */
export async function signInWithGoogle(): Promise<User> {
  const auth = getAuthInstance()
  const result = await signInWithPopup(auth, googleProvider)
  return result.user
}

/** Sign in with email and password. */
export async function signInWithEmail(
  email: string,
  password: string,
): Promise<User> {
  const auth = getAuthInstance()
  const result = await signInWithEmailAndPassword(auth, email, password)
  return result.user
}

/** Sign the current user out. */
export async function signOutUser(): Promise<void> {
  const auth = getAuthInstance()
  await firebaseSignOut(auth)
}

/** Subscribe to auth-state changes.  Returns an unsubscribe function. */
export function onAuth(callback: (user: User | null) => void): () => void {
  const auth = getAuthInstance()
  return onAuthStateChanged(auth, callback)
}

export type { User }
