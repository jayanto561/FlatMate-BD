import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import { getFunctions, httpsCallable } from 'firebase/functions'
import { getDb } from '../db'
import { cleanMessage, canRequestSeat } from './messaging-core'

export interface ConversationDoc {
  id: string
  listingId: string
  listingTitle: string
  participants: string[]
  participantNames: Record<string, string>
  lastMessageText?: string
  updatedAt?: { toMillis(): number } | null
}

export interface MessageDoc {
  id: string
  senderUid: string
  text: string
  createdAt?: { toMillis(): number } | null
}

export type SeatStatus =
  'pending' | 'accepted' | 'declined' | 'released' | 'cancelled'

export interface SeatRequestDoc {
  id: string
  listingId: string
  listingTitle: string
  requesterUid: string
  requesterName: string
  ownerUid: string
  seats: number
  status: SeatStatus
  updatedAt?: { toMillis(): number } | null
}

/** Starts a conversation between the poster and a requester. Safe to call again: it reuses the thread. */
export async function startConversation(
  listing: {
    id: string
    title: string
    authorUid: string
    authorName: string
    status: string
  },
  requester: { uid: string; name: string },
): Promise<string> {
  if (listing.authorUid === requester.uid)
    throw new Error('This is your own listing.')
  if (listing.status !== 'approved')
    throw new Error('This listing is not open yet.')
  // The startConversation callable checks blocks and the daily limit, then opens the thread (or returns the existing one).
  const fn = httpsCallable<
    { listingId: string; requesterName: string },
    { id: string }
  >(getFunctions(undefined, 'asia-southeast1'), 'startConversation')
  const res = await fn({
    listingId: listing.id,
    requesterName: requester.name.slice(0, 120) || 'Student',
  })
  return res.data.id
}

export async function sendMessage(
  conversationId: string,
  senderUid: string,
  raw: string,
): Promise<void> {
  // The sendMessage callable checks participants, blocks and the daily limit, then writes the message.
  void senderUid
  const text = cleanMessage(raw)
  const fn = httpsCallable<
    { conversationId: string; text: string },
    { ok: boolean }
  >(getFunctions(undefined, 'asia-southeast1'), 'sendMessage')
  await fn({ conversationId, text })
}

export function watchMyConversations(
  uid: string,
  next: (items: ConversationDoc[]) => void,
  fail: (e: Error) => void,
) {
  const q = query(
    collection(getDb(), 'conversations'),
    where('participants', 'array-contains', uid),
  )
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ConversationDoc, 'id'>),
      }))
      items.sort(
        (a, b) =>
          (b.updatedAt?.toMillis() ?? 0) - (a.updatedAt?.toMillis() ?? 0),
      )
      next(items)
    },
    fail,
  )
}

export function watchMessages(
  conversationId: string,
  next: (items: MessageDoc[]) => void,
  fail: (e: Error) => void,
) {
  return onSnapshot(
    collection(getDb(), 'conversations', conversationId, 'messages'),
    (snap) => {
      const items = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MessageDoc, 'id'>),
      }))
      items.sort(
        (a, b) =>
          (a.createdAt?.toMillis() ?? Date.now()) -
          (b.createdAt?.toMillis() ?? Date.now()),
      )
      next(items)
    },
    fail,
  )
}

/** Requester asks for seats. One pending request per listing at a time. */
export async function requestSeat(
  listing: {
    id: string
    title: string
    authorUid: string
    status: string
    seats: number
  },
  requester: { uid: string; name: string },
  seats = 1,
): Promise<string> {
  canRequestSeat({
    listingStatus: listing.status,
    authorUid: listing.authorUid,
    requesterUid: requester.uid,
    seats,
    available: listing.seats,
  })
  // The requestSeat callable re-checks the listing, duplicates and the daily limit, then writes the request.
  const fn = httpsCallable<
    { listingId: string; seats: number; requesterName: string },
    { id: string }
  >(getFunctions(undefined, 'asia-southeast1'), 'requestSeat')
  const res = await fn({
    listingId: listing.id,
    seats,
    requesterName: requester.name.slice(0, 120) || 'Student',
  })
  return res.data.id
}

/** Requesters may cancel while pending. Owner decisions go through the seatDecision callable. */
export async function cancelSeatRequest(requestId: string): Promise<void> {
  await updateDoc(doc(getDb(), 'seatRequests', requestId), {
    status: 'cancelled',
    updatedAt: serverTimestamp(),
  })
}

export function watchSeatRequests(
  uid: string,
  role: 'owner' | 'requester',
  next: (items: SeatRequestDoc[]) => void,
  fail: (e: Error) => void,
) {
  const field = role === 'owner' ? 'ownerUid' : 'requesterUid'
  return onSnapshot(
    query(collection(getDb(), 'seatRequests'), where(field, '==', uid)),
    (snap) =>
      next(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<SeatRequestDoc, 'id'>),
        })),
      ),
    fail,
  )
}

export type OwnerSeatDecision = 'accepted' | 'declined' | 'released'

/** Owner accept, decline or release. The server checks ownership and updates seat counts in one transaction. */
export async function decideSeatRequest(
  requestId: string,
  decision: OwnerSeatDecision,
): Promise<{ status: SeatStatus }> {
  const fn = httpsCallable<
    { requestId: string; decision: OwnerSeatDecision },
    { status: SeatStatus }
  >(getFunctions(undefined, 'asia-southeast1'), 'seatDecision')
  const res = await fn({ requestId, decision })
  return res.data
}
