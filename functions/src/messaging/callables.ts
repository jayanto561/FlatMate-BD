import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'
import { consumeDailyLimit } from '../moderation/callables.ts'
import {
  DAILY_MESSAGE_LIMIT,
  DAILY_THREAD_LIMIT,
  checkThreadStart,
  DAILY_SEAT_REQUEST_LIMIT,
  MessagingError,
  checkSeatRequest,
  cleanMessageText,
  validConversationId,
  validListingId,
  validateSeatCount,
} from './logic.ts'

function toHttps(e: unknown): never {
  if (e instanceof MessagingError) throw new HttpsError(e.code, e.message)
  throw e
}

/** Writes one message and updates the thread preview. Participants only, not across a block, daily limit. */
export async function postMessage(
  uid: string,
  raw: { conversationId: unknown; text: unknown },
) {
  let text: string
  try {
    if (!validConversationId(raw.conversationId))
      throw new MessagingError('invalid-argument', 'Unknown conversation.')
    text = cleanMessageText(raw.text)
  } catch (e) {
    toHttps(e)
  }
  const conversationId = raw.conversationId as string
  const db = getFirestore()
  const convRef = db.collection('conversations').doc(conversationId)
  const conv = await convRef.get()
  if (!conv.exists)
    throw new HttpsError('not-found', 'That conversation no longer exists.')
  const participants = (conv.get('participants') as string[] | undefined) ?? []
  if (!participants.includes(uid))
    throw new HttpsError(
      'permission-denied',
      'Only the people in this conversation can write to it.',
    )
  const other = participants.find((p) => p !== uid)
  if (other) {
    const [a, b] = await Promise.all([
      db.collection('blocks').doc(`${uid}_${other}`).get(),
      db.collection('blocks').doc(`${other}_${uid}`).get(),
    ])
    if (a.exists || b.exists)
      throw new HttpsError(
        'permission-denied',
        'You cannot message this person.',
      )
  }
  await consumeDailyLimit(uid, 'message', DAILY_MESSAGE_LIMIT)
  const batch = db.batch()
  batch.set(convRef.collection('messages').doc(), {
    senderUid: uid,
    text,
    createdAt: FieldValue.serverTimestamp(),
  })
  batch.update(convRef, {
    lastMessageText: text.slice(0, 140),
    updatedAt: FieldValue.serverTimestamp(),
  })
  await batch.commit()
  return { ok: true }
}

/** Places a pending seat request for the caller. Duplicate pending requests and daily limit enforced here. */
export async function placeSeatRequest(
  uid: string,
  raw: { listingId: unknown; seats: unknown; requesterName: unknown },
) {
  let seats: number
  try {
    if (!validListingId(raw.listingId))
      throw new MessagingError('invalid-argument', 'Unknown listing.')
    seats = validateSeatCount(raw.seats)
  } catch (e) {
    toHttps(e)
  }
  const listingId = raw.listingId as string
  const db = getFirestore()
  const listing = await db.collection('listings').doc(listingId).get()
  if (!listing.exists)
    throw new HttpsError('not-found', 'That listing no longer exists.')
  const l = listing.data() as {
    status: string
    authorUid: string
    seats: number
    title?: string
  }
  try {
    checkSeatRequest({
      listingStatus: l.status,
      authorUid: l.authorUid,
      requesterUid: uid,
      seats,
      available: l.seats ?? 0,
    })
  } catch (e) {
    toHttps(e)
  }
  const pending = await db
    .collection('seatRequests')
    .where('listingId', '==', listingId)
    .where('requesterUid', '==', uid)
    .where('status', '==', 'pending')
    .limit(1)
    .get()
  if (!pending.empty)
    throw new HttpsError(
      'failed-precondition',
      'You already have a pending seat request for this listing.',
    )
  await consumeDailyLimit(uid, 'seat', DAILY_SEAT_REQUEST_LIMIT)
  const ref = db.collection('seatRequests').doc()
  const name =
    typeof raw.requesterName === 'string'
      ? raw.requesterName.trim().slice(0, 120)
      : ''
  await ref.set({
    id: ref.id,
    listingId,
    listingTitle: (l.title ?? '').slice(0, 120),
    requesterUid: uid,
    requesterName: name || 'Student',
    ownerUid: l.authorUid,
    seats,
    status: 'pending',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { id: ref.id }
}

/** Opens the thread between the caller and a poster, or returns the existing one. Blocks and daily limit checked here. */
export async function startThread(
  uid: string,
  raw: { listingId: unknown; requesterName: unknown },
) {
  if (!validListingId(raw.listingId))
    throw new HttpsError('invalid-argument', 'Unknown listing.')
  const listingId = raw.listingId
  const db = getFirestore()
  const listing = await db.collection('listings').doc(listingId).get()
  if (!listing.exists)
    throw new HttpsError('not-found', 'That listing no longer exists.')
  const l = listing.data() as {
    status: string
    authorUid: string
    authorName?: string
    title?: string
  }
  try {
    checkThreadStart({
      listingStatus: l.status,
      authorUid: l.authorUid,
      requesterUid: uid,
    })
  } catch (e) {
    toHttps(e)
  }
  const id = `${listingId}__${uid}`
  const convRef = db.collection('conversations').doc(id)
  if ((await convRef.get()).exists) return { id }
  const [a, b] = await Promise.all([
    db.collection('blocks').doc(`${l.authorUid}_${uid}`).get(),
    db.collection('blocks').doc(`${uid}_${l.authorUid}`).get(),
  ])
  if (a.exists || b.exists)
    throw new HttpsError('permission-denied', 'You cannot message this person.')
  await consumeDailyLimit(uid, 'thread', DAILY_THREAD_LIMIT)
  const name =
    typeof raw.requesterName === 'string'
      ? raw.requesterName.trim().slice(0, 120)
      : ''
  await convRef.set({
    listingId,
    listingTitle: (l.title ?? '').slice(0, 120),
    participants: [l.authorUid, uid],
    participantNames: {
      [l.authorUid]: (l.authorName ?? '').slice(0, 120) || 'Poster',
      [uid]: name || 'Student',
    },
    lastMessageText: '',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  })
  return { id }
}
