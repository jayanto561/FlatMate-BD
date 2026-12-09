/**
 * Visible text for the shared moderation components. English is the default; an app that has
 * translations (the client, through react-i18next) passes its own values in `labels`.
 */
import type { ReportReason } from './moderation-core'
import { REPORT_REASON_LABELS } from './moderation-core'
import type { VerificationStatus } from './moderation-store'

export interface BlockLabels {
  block: string
  unblock: string
}

export const BLOCK_LABELS: BlockLabels = {
  block: 'Block this person',
  unblock: 'Unblock this person',
}

export interface ReportLabels {
  reason: string
  /** Text shown for each stored reason; the stored value itself is never translated. */
  reasons: Record<ReportReason, string>
  details: string
  send: string
  sending: string
  thanks: string
  notSent: string
}

export const REPORT_LABELS: ReportLabels = {
  reason: 'Reason',
  reasons: REPORT_REASON_LABELS,
  details: 'Details (optional)',
  send: 'Send report',
  sending: 'Sending…',
  thanks: 'Thank you. Our team will review this report.',
  notSent: 'Report not sent.',
}

export interface VerifiedBadgeLabels {
  verified: string
}

export const VERIFIED_BADGE_LABELS: VerifiedBadgeLabels = {
  verified: 'Identity verified',
}

export interface IdentityLabels {
  region: string
  title: string
  /** Text before the status value, e.g. "Status:". */
  status: string
  statuses: Record<VerificationStatus | 'none', string>
  upload: string
  thanks: string
  uploadFailed: string
}

export const IDENTITY_LABELS: IdentityLabels = {
  region: 'Identity verification',
  title: 'Verify your identity',
  status: 'Status:',
  statuses: {
    none: 'Not verified yet',
    pending: 'Under review',
    verified: 'Verified',
    rejected: 'Not approved',
  },
  upload: 'Upload a photo of your national ID (JPEG or PNG, under 5 MB)',
  thanks: 'Thanks. We will review your ID and tell you the result here.',
  uploadFailed: 'Upload failed.',
}
