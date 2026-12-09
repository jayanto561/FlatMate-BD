import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore'
import { getDb } from '../db'
import {
  normaliseUniversity,
  SEED_UNIVERSITIES,
  type University,
} from './universities'

export const UNIVERSITIES_COLLECTION = 'universities'

/**
 * Live list of universities from Firestore (public read). Falls back to the
 * bundled seed list when the collection is empty or cannot be read, so the
 * matching and map features keep working before an admin has entered data.
 */
export function watchUniversities(
  next: (list: University[], source: 'firestore' | 'seed') => void,
  fail?: (e: Error) => void,
) {
  return onSnapshot(
    collection(getDb(), UNIVERSITIES_COLLECTION),
    (snap) => {
      const list = snap.docs
        .map((d) => normaliseUniversity(d.id, d.data()))
        .filter((u): u is University => u !== null && u.active !== false)
        .sort((a, b) => a.shortName.localeCompare(b.shortName))
      if (list.length) next(list, 'firestore')
      else next([...SEED_UNIVERSITIES], 'seed')
    },
    (e) => {
      next([...SEED_UNIVERSITIES], 'seed')
      fail?.(e)
    },
  )
}

/** Admin only (enforced by firestore.rules). */
export async function saveUniversity(u: University) {
  const { id, ...rest } = u
  await setDoc(
    doc(getDb(), UNIVERSITIES_COLLECTION, id),
    { ...rest, updatedAt: serverTimestamp() },
    { merge: true },
  )
}

/** Admin only. Deleting removes it from pickers; existing references keep the id. */
export const deleteUniversity = (id: string) =>
  deleteDoc(doc(getDb(), UNIVERSITIES_COLLECTION, id))

/** Stable slug id for new universities, e.g. "Dhaka Uni" -> "dhaka-uni". */
export function universityIdFromName(name: string) {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
