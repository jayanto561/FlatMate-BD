import {
  collection,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
  writeBatch,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import { deleteObject, getStorage, ref, uploadBytes } from 'firebase/storage'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { getDb } from '../db'
import {
  blockDocId,
  cleanDetails,
  idStoragePath,
  validateIdFile,
  type ReportReason,
} from './moderation-core'

export type ReportTarget = 'listing' | 'user'

export interface ReportDoc {
  id: string
  reporterUid: string
  targetType: ReportTarget
  targetId: string
  reason: ReportReason
  details: string
  status: 'open' | 'resolved'
}

export type VerificationStatus = 'pending' | 'verified' | 'rejected'

export interface VerificationDoc {
  uid: string
  status: VerificationStatus
  storagePath?: string
  reason?: string
}

/** Rate limited on the server: callable submitReport. */
export async function fileReport(input: {
  targetType: ReportTarget
  targetId: string
  reason: ReportReason
  details: string
}): Promise<void> {
  const fn = httpsCallable(
    getFunctions(undefined, 'asia-southeast1'),
    'submitReport',
  )
  await fn({ ...input, details: cleanDetails(input.details) })
}

export async function blockUser(
  blockerUid: string,
  blockedUid: string,
): Promise<void> {
  if (blockerUid === blockedUid) throw new Error('You cannot block yourself.')
  await setDoc(doc(getDb(), 'blocks', blockDocId(blockerUid, blockedUid)), {
    blockerUid,
    blockedUid,
    createdAt: serverTimestamp(),
  })
}

export async function unblockUser(
  blockerUid: string,
  blockedUid: string,
): Promise<void> {
  const { deleteDoc } = await import('firebase/firestore')
  await deleteDoc(doc(getDb(), 'blocks', blockDocId(blockerUid, blockedUid)))
}

export async function isBlocked(
  viewerUid: string,
  otherUid: string,
): Promise<boolean> {
  const snap = await getDoc(
    doc(getDb(), 'blocks', blockDocId(viewerUid, otherUid)),
  )
  return snap.exists()
}

/** Uploads the ID photo privately, then asks the server to open a pending review (rate limited). */
export async function submitIdentity(uid: string, file: File): Promise<void> {
  validateIdFile(file)
  const path = idStoragePath(
    uid,
    `${crypto.randomUUID()}-${file.name.replace(/[^\w.]/g, '_').slice(0, 60)}`,
  )
  await uploadBytes(ref(getStorage(), path), file, { contentType: file.type })
  const fn = httpsCallable(
    getFunctions(undefined, 'asia-southeast1'),
    'submitIdentity',
  )
  await fn({ storagePath: path })
}

export function watchVerifications(
  status: VerificationStatus,
  next: (items: VerificationDoc[]) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    query(
      collection(getDb(), 'identityVerifications'),
      where('status', '==', status),
    ),
    (snap) =>
      next(
        snap.docs.map((d) => ({
          uid: d.id,
          ...(d.data() as Omit<VerificationDoc, 'uid'>),
        })),
      ),
    fail,
  )
}

/** Admin decision. Deletes the ID photo first, then records the outcome and the public badge. */
export async function decideVerification(
  item: VerificationDoc,
  reviewerUid: string,
  decision: 'verified' | 'rejected',
  reason = '',
): Promise<void> {
  if (item.storagePath) {
    await deleteObject(ref(getStorage(), item.storagePath))
  }
  const db = getDb()
  const batch = writeBatch(db)
  batch.update(doc(db, 'identityVerifications', item.uid), {
    status: decision,
    reason: reason.slice(0, 300),
    reviewerUid,
    reviewedAt: serverTimestamp(),
    storagePath: deleteField(),
  })
  const badge = doc(db, 'verifiedUsers', item.uid)
  if (decision === 'verified')
    batch.set(badge, { verifiedAt: serverTimestamp() })
  else batch.delete(badge)
  await batch.commit()
}

export function watchOpenReports(
  next: (items: ReportDoc[]) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    query(collection(getDb(), 'reports'), where('status', '==', 'open')),
    (snap) =>
      next(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ReportDoc, 'id'>),
        })),
      ),
    fail,
  )
}

export async function resolveReport(
  reportId: string,
  reviewerUid: string,
  note: string,
): Promise<void> {
  await updateDoc(doc(getDb(), 'reports', reportId), {
    status: 'resolved',
    resolverUid: reviewerUid,
    resolutionNote: note.slice(0, 500),
    resolvedAt: serverTimestamp(),
  })
}

export async function isVerified(uid: string): Promise<boolean> {
  return (await getDoc(doc(getDb(), 'verifiedUsers', uid))).exists()
}
