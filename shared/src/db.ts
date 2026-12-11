import { listingTypes } from './matching'
import type { ListingType } from './matching'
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
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  serverTimestamp,
} from 'firebase/firestore'
import { getApp, type FirebaseApp } from 'firebase/app'
import type {
  Firestore,
  CollectionReference,
  DocumentData,
  QueryConstraint,
} from 'firebase/firestore'

const dbInstances = new WeakMap<FirebaseApp, Firestore>()

/** Get (or create) the shared Firestore instance. */
export function getDb(app: FirebaseApp = getApp()): Firestore {
  let dbInstance = dbInstances.get(app)
  if (!dbInstance) {
    dbInstance = getFirestore(app)
    dbInstances.set(app, dbInstance)
  }
  return dbInstance
}

/* ------------------------------------------------------------------ */
/*  Collection references                                              */
/* ------------------------------------------------------------------ */

/** All room-listing posts (owner-submitted, admin-approved). */
export function listingsCol(): CollectionReference<DocumentData> {
  return collection(getDb(), 'listings')
}

export type UserPanel = 'client' | 'owner' | 'admin'

export const USER_PANEL_COLLECTIONS: Record<UserPanel, string> = {
  client: 'client_users',
  owner: 'owner_users',
  admin: 'admin_users',
}

/** User profile documents for a specific panel (keyed by Firebase UID). */
export function usersCol(
  panel: UserPanel = 'client',
): CollectionReference<DocumentData> {
  return collection(getDb(), USER_PANEL_COLLECTIONS[panel])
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
  type: ListingType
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
  if (!listingTypes.includes(data.type))
    throw new Error('Choose a supported listing type.')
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
  return snap.exists() && listingTypes.includes(snap.data().type)
    ? { id: snap.id, ...snap.data() }
    : null
}

/** Fetch listings, optionally filtered by status. */
export async function fetchListings(
  status?: 'pending' | 'approved' | 'rejected',
) {
  const constraints: QueryConstraint[] = [orderBy('createdAt', 'desc')]
  if (status) constraints.unshift(where('status', '==', status))
  const q = query(listingsCol(), ...constraints)
  const snap = await getDocs(q)
  return snap.docs
    .filter((d) => listingTypes.includes(d.data().type))
    .map((d) => ({ id: d.id, ...d.data() }))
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

/* ------------------------------------------------------------------ */
/*  User profile CRUD (admin access)                                   */
/* ------------------------------------------------------------------ */

export interface UserProfile {
  uid: string
  displayName: string
  email: string
  photoURL: string
  provider: string // e.g. 'google.com'
  status: 'active' | 'suspended'
  role: 'client' | 'owner' | 'admin'
  createdAt: ReturnType<typeof serverTimestamp>
  lastLoginAt: ReturnType<typeof serverTimestamp>
}

/**
 * Upsert a user profile document in Firestore.
 * Called on every successful sign-in so lastLoginAt stays fresh.
 */
export async function upsertUser(
  data: Omit<UserProfile, 'createdAt' | 'lastLoginAt' | 'status' | 'role'> & {
    status?: UserProfile['status']
    role?: UserProfile['role']
  },
  panel: UserPanel = 'client',
): Promise<void> {
  const colName = USER_PANEL_COLLECTIONS[panel]
  const ref = doc(getDb(), colName, data.uid)
  const snap = await getDoc(ref)
  if (snap.exists()) {
    // Only refresh mutable fields — preserve status/role set by admin.
    await updateDoc(ref, {
      displayName: data.displayName,
      email: data.email,
      photoURL: data.photoURL,
      lastLoginAt: serverTimestamp(),
    })
  } else {
    await setDoc(ref, {
      ...data,
      status: data.status ?? 'active',
      role: data.role ?? panel,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    })
  }
}

/** Fetch all registered users for a given panel (admin only). */
export async function fetchUsers(
  panel: UserPanel = 'client',
): Promise<(UserProfile & { id: string })[]> {
  const snap = await getDocs(usersCol(panel))
  const rows = snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as UserProfile),
  }))
  return rows.sort((a, b) => {
    const ta =
      (a.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ??
      0
    const tb =
      (b.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.() ??
      0
    return tb - ta
  })
}

/** Update a user's status (active / suspended). */
export async function setUserStatus(
  uid: string,
  status: 'active' | 'suspended',
  panel: UserPanel = 'client',
): Promise<void> {
  await updateDoc(doc(getDb(), USER_PANEL_COLLECTIONS[panel], uid), { status })
}

/** Update a user's role. */
export async function setUserRole(
  uid: string,
  role: UserProfile['role'],
  panel: UserPanel = 'client',
): Promise<void> {
  await updateDoc(doc(getDb(), USER_PANEL_COLLECTIONS[panel], uid), { role })
}

/** Hard-delete a user document (does not delete their Firebase Auth account). */
export async function removeUser(
  uid: string,
  panel: UserPanel = 'client',
): Promise<void> {
  await deleteDoc(doc(getDb(), USER_PANEL_COLLECTIONS[panel], uid))
}
