import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  runTransaction,
} from 'firebase/firestore'
import { getDb } from './db'
import { validateListing, validateProfile } from './matching'
import type { MatchListing, MatchProfile } from './matching'
export function watchMatchProfile(
  uid: string,
  next: (p: MatchProfile | null) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    doc(getDb(), 'matching_profiles', uid),
    (s) => next(s.exists() ? (s.data() as MatchProfile) : null),
    fail,
  )
}
export async function saveMatchProfile(uid: string, profile: MatchProfile) {
  validateProfile(profile)
  await setDoc(doc(getDb(), 'matching_profiles', uid), {
    ...profile,
    updatedAt: serverTimestamp(),
  })
}
export const deleteMatchProfile = (uid: string) =>
  deleteDoc(doc(getDb(), 'matching_profiles', uid))
export function watchMatchListings(
  mode: 'public' | 'owner' | 'admin',
  uid: string,
  next: (l: MatchListing[]) => void,
  fail: (e: Error) => void,
) {
  const c = collection(getDb(), 'listings')
  const q =
    mode === 'admin'
      ? query(c)
      : query(
          c,
          where(
            mode === 'public' ? 'status' : 'authorUid',
            '==',
            mode === 'public' ? 'approved' : uid,
          ),
        )
  return onSnapshot(
    q,
    (s) =>
      next(
        s.docs
          .sort(
            (a, b) =>
              (b.data().updatedAt?.toMillis?.() ?? 0) -
              (a.data().updatedAt?.toMillis?.() ?? 0),
          )
          .filter((d) => d.data().matchingVersion === 1)
          .map((d) => ({ ...d.data(), id: d.id }) as MatchListing),
      ),
    fail,
  )
}
export async function saveMatchListing(listing: MatchListing) {
  validateListing(listing)
  const ref = listing.id
    ? doc(getDb(), 'listings', listing.id)
    : doc(collection(getDb(), 'listings'))
  await setDoc(ref, {
    ...listing,
    id: ref.id,
    matchingVersion: 1,
    status: 'pending',
    rejectionReason: '',
    updatedAt: serverTimestamp(),
  })
}
export async function reviewMatchListing(
  id: string,
  status: 'approved' | 'rejected',
  reason: string,
  reviewerUid: string,
) {
  if (status === 'rejected' && !reason.trim())
    throw new Error('Enter a rejection reason.')
  const db = getDb(),
    ref = doc(db, 'listings', id),
    audit = doc(collection(db, 'listing_reviews'))
  await runTransaction(db, async (tx) => {
    const current = await tx.get(ref)
    if (!current.exists() || current.data().status !== 'pending')
      throw new Error(
        'This listing has already been reviewed. Refresh the queue.',
      )
    tx.update(ref, {
      status,
      rejectionReason: reason.trim(),
      updatedAt: serverTimestamp(),
    })
    tx.set(audit, {
      listingId: id,
      status,
      reason: reason.trim(),
      reviewerUid,
      reviewedAt: serverTimestamp(),
    })
  })
}
