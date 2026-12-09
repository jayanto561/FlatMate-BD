/** Pure moderation helpers. Shared by client, owner and admin apps. */

export const REPORT_REASONS = [
  'spam',
  'scam',
  'fake-listing',
  'harassment',
  'unsafe',
  'other',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam or ads',
  scam: 'Scam or asking for money first',
  'fake-listing': 'Fake or misleading listing',
  harassment: 'Harassment',
  unsafe: 'Unsafe or illegal',
  other: 'Something else',
}

export const MAX_REPORT_DETAILS = 500
export const MAX_ID_UPLOAD_BYTES = 5 * 1024 * 1024
export const ID_UPLOAD_TYPES = ['image/jpeg', 'image/png'] as const

export function validateIdFile(file: { type: string; size: number }): void {
  if (!(ID_UPLOAD_TYPES as readonly string[]).includes(file.type))
    throw new Error('Upload a JPEG or PNG photo of your ID.')
  if (file.size > MAX_ID_UPLOAD_BYTES)
    throw new Error('Keep the ID photo under 5 MB.')
}

/** Storage path for an ID upload. Kept private: only admins can read it. */
export function idStoragePath(uid: string, fileName: string): string {
  return `idVerifications/${uid}/${fileName}`
}

export function blockDocId(blockerUid: string, blockedUid: string): string {
  return `${blockerUid}_${blockedUid}`
}

export function cleanDetails(raw: unknown): string {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/\u0000/g, '')
    .trim()
    .slice(0, MAX_REPORT_DETAILS)
}
