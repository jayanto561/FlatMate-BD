import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { HttpsError } from 'firebase-functions/v2/https'
import {
  DAILY_ID_SUBMISSION_LIMIT,
  DAILY_REPORT_LIMIT,
  isOwnIdPath,
  takeDailySlot,
  utcDay,
  validateReport,
} from './logic.ts'

/** Shared transaction: one counter document per user per UTC day. */
export async function consumeDailyLimit(
  uid: string,
  kind: string,
  limit: number,
  now = new Date(),
): Promise<void> {
  const db = getFirestore()
  const ref = db.collection('rateLimits').doc(`${uid}_${kind}_${utcDay(now)}`)
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const slot = takeDailySlot(snap.get('count') as number | undefined, limit)
    if (!slot.allowed)
      throw new HttpsError(
        'resource-exhausted',
        'Daily limit reached. Try again tomorrow (UTC).',
      )
    tx.set(
      ref,
      { count: slot.next, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
  })
}

export async function createReport(
  uid: string,
  raw: {
    targetType: unknown
    targetId: unknown
    reason: unknown
    details: unknown
  },
) {
  let input
  try {
    input = validateReport(raw)
  } catch (e) {
    throw new HttpsError(
      'invalid-argument',
      e instanceof Error ? e.message : 'Invalid report.',
    )
  }
  const db = getFirestore()
  if (input.targetType === 'listing') {
    const listing = await db.collection('listings').doc(input.targetId).get()
    if (!listing.exists)
      throw new HttpsError('not-found', 'That listing no longer exists.')
  }
  await consumeDailyLimit(uid, 'report', DAILY_REPORT_LIMIT)
  const doc = await db.collection('reports').add({
    reporterUid: uid,
    ...input,
    status: 'open',
    createdAt: FieldValue.serverTimestamp(),
  })
  return { id: doc.id }
}

export async function openIdentityReview(uid: string, storagePath: unknown) {
  if (!isOwnIdPath(storagePath, uid))
    throw new HttpsError('invalid-argument', 'Upload the ID photo first.')
  const [exists] = await getStorage().bucket().file(storagePath).exists()
  if (!exists) throw new HttpsError('not-found', 'Upload the ID photo first.')
  await consumeDailyLimit(uid, 'identity', DAILY_ID_SUBMISSION_LIMIT)
  await getFirestore().collection('identityVerifications').doc(uid).set({
    uid,
    status: 'pending',
    storagePath,
    reason: '',
    submittedAt: FieldValue.serverTimestamp(),
    reviewedAt: null,
    reviewerUid: null,
  })
  return { status: 'pending' as const }
}
