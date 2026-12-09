import { getStorage, type FirebaseStorage } from 'firebase/storage'

let instance: FirebaseStorage | null = null

/** Uses the default Firebase app that initFirebase() creates, like the Firestore helpers. */
export function getStorageInstance(): FirebaseStorage {
  instance ??= getStorage()
  return instance
}
