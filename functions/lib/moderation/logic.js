/** Pure moderation rules for the server: validation and daily write limits. */
export const REPORT_REASONS = [
    'spam',
    'scam',
    'fake-listing',
    'harassment',
    'unsafe',
    'other',
];
export const REPORT_TARGETS = ['listing', 'user'];
export const DAILY_REPORT_LIMIT = 20;
export const DAILY_ID_SUBMISSION_LIMIT = 3;
export class ModerationError extends Error {
    code;
    constructor(code, message) {
        super(message);
        this.code = code;
    }
}
export function validateReport(input) {
    if (!REPORT_TARGETS.includes(input.targetType))
        throw new ModerationError('invalid-argument', 'Unknown report target.');
    if (typeof input.targetId !== 'string' ||
        !/^[\w@.-]{1,200}$/.test(input.targetId))
        throw new ModerationError('invalid-argument', 'Unknown report target.');
    if (!REPORT_REASONS.includes(input.reason))
        throw new ModerationError('invalid-argument', 'Choose a reason.');
    const details = typeof input.details === 'string' ? input.details.slice(0, 500) : '';
    return {
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        details,
    };
}
/** Storage path must sit under the caller's own folder and use a safe file name. */
export function isOwnIdPath(path, uid) {
    return (typeof path === 'string' &&
        new RegExp(`^idVerifications/${uid}/[\\w.-]{1,120}$`).test(path));
}
export function utcDay(now) {
    return now.toISOString().slice(0, 10);
}
/** Fixed daily window per user. Returns the new count, or refuses once the limit is reached. */
export function takeDailySlot(current, limit) {
    const used = typeof current === 'number' && current >= 0 ? current : 0;
    if (used >= limit)
        return { allowed: false, next: used };
    return { allowed: true, next: used + 1 };
}
