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
export { MATCHING_LABELS_EN, MATCHING_LABELS_BN } from './matchingLabels'
export type {
  MatchingLabels,
  MatchingOptionValue,
  MatchingEssentialKey,
} from './matchingLabels'
export * from './properties'
export * from './property-store'
export { PanelAccount } from './PanelAccount'
export * from './geo/index'
export {
  watchUniversities,
  saveUniversity,
  deleteUniversity,
  universityIdFromName,
  UNIVERSITIES_COLLECTION,
} from './geo/universityStore'
export { LocationPicker } from './maps/LocationPicker'
export { NearbyMap } from './maps/NearbyMap'
export type { NearbyMapProps } from './maps/NearbyMap'
export type { LocationPickerProps } from './maps/LocationPicker'
export { useLiveLocation, currentPositionOnce } from './maps/useLiveLocation'
export type { LiveLocationStatus } from './maps/useLiveLocation'
export {
  loadGoogleMaps,
  importMapsLibrary,
  mapIdFromEnv,
  DEFAULT_MAP_ID,
} from './maps/loadGoogleMaps'
export {
  aiParsePreferences,
  aiListingDescription,
  aiExplainMatch,
  aiScamCheck,
} from './ai/client'
export type {
  AiTask,
  SuggestedPreferences,
  ParsePreferencesResult,
  DescriptionResult,
  ExplainResult,
  ScamResult,
} from './ai/client'
export * from './messaging/messaging-core'
export {
  startConversation,
  sendMessage,
  watchMyConversations,
  watchMessages,
  requestSeat,
  cancelSeatRequest,
  watchSeatRequests,
  decideSeatRequest,
} from './messaging/messaging-store'
export type {
  ConversationDoc,
  MessageDoc,
  SeatRequestDoc,
  SeatStatus,
  OwnerSeatDecision,
} from './messaging/messaging-store'
export { Inbox } from './messaging/Inbox'
export { OwnerSeatRequests, MySeatRequests } from './messaging/SeatRequests'
export {
  INBOX_LABELS,
  SEAT_LABELS,
  type InboxLabels,
  type SeatLabels,
} from './messaging/labels'
export { initAppCheck } from './appcheck'
export {
  REPORT_REASONS,
  REPORT_REASON_LABELS,
  MAX_REPORT_DETAILS,
  validateIdFile,
  blockDocId,
} from './moderation/moderation-core'
export type { ReportReason } from './moderation/moderation-core'
export {
  fileReport,
  blockUser,
  unblockUser,
  isBlocked,
  submitIdentity,
  watchVerifications,
  decideVerification,
  watchOpenReports,
  resolveReport,
  isVerified,
} from './moderation/moderation-store'
export type {
  ReportDoc,
  VerificationDoc,
  VerificationStatus,
} from './moderation/moderation-store'
export { ReportButton } from './moderation/ReportListing'
export { BlockButton } from './moderation/BlockButton'
export { VerifiedBadge } from './moderation/VerifiedBadge'
export { IdentityVerification } from './moderation/IdentityVerification'
export {
  BLOCK_LABELS,
  REPORT_LABELS,
  VERIFIED_BADGE_LABELS,
  IDENTITY_LABELS,
  type BlockLabels,
  type ReportLabels,
  type VerifiedBadgeLabels,
  type IdentityLabels,
} from './moderation/labels'
export { watchNotifications, markNotificationRead } from './notifications/store'
export type { NotificationDoc } from './notifications/store'
export { NotificationsPanel } from './notifications/NotificationsPanel'
export { enablePush, pushState, type PushState } from './push/push'
export { fetchApprovedPage, fetchNearbyApproved } from './geo/listingQueries'
export { connectEmulators } from './emulators'
export { EmailTestLogin } from './dev/EmailTestLogin'
