/**
 * Shared backend – public API surface.
 *
 * Every sub-app imports from "@shared" (a Vite/TS alias that points here).
 */

export { initFirebase } from './firebase.js'
export type { FirebaseConfig } from './firebase.js'

export {
  signInWithGoogle,
  signInWithEmail,
  signOutUser,
  onAuth,
  getAuthInstance,
} from './auth.js'
export type { User } from './auth.js'

export {
  getDb,
  listingsCol,
  usersCol,
  USER_PANEL_COLLECTIONS,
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
  upsertUser,
  fetchUsers,
  setUserStatus,
  setUserRole,
  removeUser,
} from './db.js'
export type { ListingData, RequestData, UserProfile, UserPanel } from './db.js'

export * from './matching'
export * from './matching-store'
export {
  MatchingProfile,
  ListingPublisher,
  MatchingReview,
} from './MatchingForms'
export * from './properties'
export * from './property-store'
export { PanelAccount } from './PanelAccount'
