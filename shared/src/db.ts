/**
 * Shared Firestore helpers.
 *
 * Centralised collection references and CRUD helpers that every
 * sub-app can import.
 */

import {
  getFirestore,
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import type {
  Firestore,
  CollectionReference,
  DocumentData,
  QueryConstraint,
} from 'firebase/firestore'

let dbInstance: Firestore | null = null

/** Get (or create) the shared Firestore instance. */
export function getDb(): Firestore {
  if (!dbInstance) dbInstance = getFirestore()
  return dbInstance
}

/* ------------------------------------------------------------------ */
/*  Collection references                                              */
/* ------------------------------------------------------------------ */

/** All room-listing posts (owner-submitted, admin-approved). */
export function listingsCol(): CollectionReference<DocumentData> {
  return collection(getDb(), 'listings')
}

/** User profile documents (keyed by Firebase UID). */
export function usersCol(): CollectionReference<DocumentData> {
  return collection(getDb(), 'users')
}

/** Room / roommate requests submitted by students. */
export function requestsCol(): CollectionReference<DocumentData> {
  return collection(getDb(), 'requests')
}

/* ------------------------------------------------------------------ */
/*  Listing CRUD                                                       */
/* ------------------------------------------------------------------ */

export interface ListingData {
  title: string
  area: string
  rent: number
  seats: number
  amenities: string[]
  description: string
  image?: string
  type: string          // 'Room for rent' | 'Roommate needed' | 'Sublet needed'
  authorUid: string
  authorName: string
  authorRole: 'Owner' | 'Student'
  status: 'pending' | 'approved' | 'rejected'
  rejectionReason?: string
  createdAt: ReturnType<typeof serverTimestamp>
  updatedAt: ReturnType<typeof serverTimestamp>
}

/** Owner creates a new listing (status = "pending"). */
export async function createListing(
  data: Omit<ListingData, 'status' | 'createdAt' | 'updatedAt'>,
): Promise<string> {
  const ref = await addDoc(listingsCol(), {
    ...data,
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return ref.id
}

/** Admin approves a listing so it shows on the client portal. */
export async function approveListing(listingId: string): Promise<void> {
  await updateDoc(doc(getDb(), 'listings', listingId), {
    status: 'approved',
    updatedAt: serverTimestamp(),
  })
}

/** Admin rejects a listing with a reason. */
export async function rejectListing(
  listingId: string,
  reason: string,
): Promise<void> {
  await updateDoc(doc(getDb(), 'listings', listingId), {
    status: 'rejected',
    rejectionReason: reason,
    updatedAt: serverTimestamp(),
  })
}

/** Fetch a single listing by ID. */
export async function getListing(listingId: string) {
  const snap = await getDoc(doc(getDb(), 'listings', listingId))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

/** Fetch listings, optionally filtered by status. */
export async function fetchListings(
  status?: 'pending' | 'approved' | 'rejected',
) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')]
  if (status) constraints.unshift(where('status', '==', status))
  const q = query(listingsCol(), ...constraints)
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

/* ------------------------------------------------------------------ */
/*  Request CRUD (student room/roommate requests)                      */
/* ------------------------------------------------------------------ */

export interface RequestData {
  type: 'room' | 'roommate'
  description: string
  budget?: number
  area?: string
  requesterUid: string
  requesterName: string
  requesterEmail: string
  createdAt: ReturnType<typeof serverTimestamp>
}

/** Student submits a room or roommate request. */
export async function createRequest(
  data: Omit<RequestData, 'createdAt'>,
): Promise<string> {
  const ref = await addDoc(requestsCol(), {
    ...data,
    createdAt: serverTimestamp(),
  })
  return ref.id
}

/** Fetch all requests (admin view). */
export async function fetchRequests() {
  const q = query(requestsCol(), orderBy('createdAt', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

/** Delete a request by ID. */
export async function deleteRequest(requestId: string): Promise<void> {
  await deleteDoc(doc(getDb(), 'requests', requestId))
}

/* Re-export timestamp helper for convenience */
export { serverTimestamp }
