/** Pure moderation rules for the server: validation and daily write limits. */

export const REPORT_REASONS = [
  'spam',
  'scam',
  'fake-listing',
  'harassment',
  'unsafe',
  'other',
] as const
export const REPORT_TARGETS = ['listing', 'user'] as const
export const DAILY_REPORT_LIMIT = 20
export const DAILY_ID_SUBMISSION_LIMIT = 3

export class ModerationError extends Error {
  readonly code: 'invalid-argument' | 'resource-exhausted'
  constructor(
    code: 'invalid-argument' | 'resource-exhausted',
    message: string,
  ) {
    super(message)
    this.code = code
  }
}

export function validateReport(input: {
  targetType: unknown
  targetId: unknown
  reason: unknown
  details: unknown
}) {
  if (
    !REPORT_TARGETS.includes(
      input.targetType as (typeof REPORT_TARGETS)[number],
    )
  )
    throw new ModerationError('invalid-argument', 'Unknown report target.')
  if (
    typeof input.targetId !== 'string' ||
    !/^[\w@.-]{1,200}$/.test(input.targetId)
  )
    throw new ModerationError('invalid-argument', 'Unknown report target.')
  if (!REPORT_REASONS.includes(input.reason as (typeof REPORT_REASONS)[number]))
    throw new ModerationError('invalid-argument', 'Choose a reason.')
  const details =
    typeof input.details === 'string' ? input.details.slice(0, 500) : ''
  return {
    targetType: input.targetType as (typeof REPORT_TARGETS)[number],
    targetId: input.targetId,
    reason: input.reason as (typeof REPORT_REASONS)[number],
    details,
  }
}

/** Storage path must sit under the caller's own folder and use a safe file name. */
export function isOwnIdPath(path: unknown, uid: string): path is string {
  return (
    typeof path === 'string' &&
    new RegExp(`^idVerifications/${uid}/[\\w.-]{1,120}$`).test(path)
  )
}

export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10)
}

/** Fixed daily window per user. Returns the new count, or refuses once the limit is reached. */
export function takeDailySlot(
  current: number | undefined,
  limit: number,
): { allowed: boolean; next: number } {
  const used = typeof current === 'number' && current >= 0 ? current : 0
  if (used >= limit) return { allowed: false, next: used }
  return { allowed: true, next: used + 1 }
}
