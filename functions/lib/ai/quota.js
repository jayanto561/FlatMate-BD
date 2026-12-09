import { DAILY_AI_QUOTA } from './guard.js';
/** UTC day key, e.g. 2026-12-09. Quota resets at UTC midnight. */
export function utcDayKey(now = new Date()) {
    return now.toISOString().slice(0, 10);
}
/** Firestore document id for a user's usage on a day: aiUsage/{uid}_{date}. */
export function quotaDocId(uid, now = new Date()) {
    return `${uid}_${utcDayKey(now)}`;
}
/** Pure decision used inside the Firestore transaction. */
export function nextQuota(used, limit = DAILY_AI_QUOTA) {
    const current = typeof used === 'number' && used >= 0 ? used : 0;
    if (current >= limit)
        return { allowed: false, next: current };
    return { allowed: true, next: current + 1 };
}
