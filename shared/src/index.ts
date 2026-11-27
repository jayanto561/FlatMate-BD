/**
 * Shared backend – public API surface.
 *
 * Every sub-app imports from "@shared" (a Vite/TS alias that points here).
 */

export { initFirebase } from './firebase.js'
export type { FirebaseConfig } from './firebase.js'

export {
  signInWithGoogle,
  signOutUser,
  onAuth,
  getAuthInstance,
} from './auth.js'
export type { User } from './auth.js'

export {
  getDb,
  listingsCol,
  usersCol,
  requestsCol,
  createListing,
  approveListing,
  rejectListing,
  getListing,
  fetchListings,
  createRequest,
  fetchRequests,
  deleteRequest,
  serverTimestamp,
} from './db.js'
export type { ListingData, RequestData } from './db.js'
