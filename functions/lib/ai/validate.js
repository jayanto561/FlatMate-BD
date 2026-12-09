/** Validates model replies before they reach the app. Anything unexpected is dropped or rejected. */
export const PREFERENCE_DISCLAIMER = 'This percentage measures preference alignment only. It is not a prediction of whether living together will work out.';
const clampInt = (v, min, max) => typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
    ? v
    : undefined;
const shortString = (v, max = 120) => typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const oneOf = (v, allowed) => allowed.includes(v) ? v : undefined;
const stringList = (v, max, itemMax = 160) => Array.isArray(v)
    ? v
        .filter((x) => typeof x === 'string')
        .map((x) => x.trim().slice(0, itemMax))
        .filter(Boolean)
        .slice(0, max)
    : [];
export function parseJsonReply(raw) {
    const trimmed = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    let value;
    try {
        value = JSON.parse(trimmed);
    }
    catch {
        throw new Error('The assistant reply was not valid JSON.');
    }
    if (!value || typeof value !== 'object' || Array.isArray(value))
        throw new Error('The assistant reply had the wrong shape.');
    return value;
}
export function validatePreferences(obj) {
    const s = (obj.suggested ?? {});
    const budget = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1_000_000
        ? Math.round(v)
        : undefined;
    const suggested = {
        area: shortString(s.area, 80),
        minBudget: budget(s.minBudget),
        maxBudget: budget(s.maxBudget),
        isStudent: typeof s.isStudent === 'boolean' ? s.isStudent : undefined,
        occupation: oneOf(s.occupation, [
            'Student',
            'Job holder',
            'Family',
            'Other',
        ]),
        smoking: oneOf(s.smoking, ['No', 'Yes', 'Outside only']),
        cleanliness: clampInt(s.cleanliness, 0, 4),
        guests: clampInt(s.guests, 0, 4),
        noise: clampInt(s.noise, 0, 4),
        moveIn: typeof s.moveIn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.moveIn)
            ? s.moveIn
            : undefined,
    };
    return {
        suggested,
        notes: stringList(obj.notes, 5),
        requiresConfirmation: true,
    };
}
export function validateDescription(obj) {
    const english = shortString(obj.english, 1200);
    if (!english)
        throw new Error('The assistant did not return a description.');
    return {
        english,
        banglaSummary: shortString(obj.banglaSummary, 400) ?? '',
        wordCount: english.split(/\s+/).length,
    };
}
export function validateExplanation(obj) {
    let explanation = shortString(obj.explanation, 800) ?? '';
    if (!/preference alignment/i.test(explanation))
        explanation = `${explanation}${explanation ? ' ' : ''}${PREFERENCE_DISCLAIMER}`;
    return { explanation };
}
export function validateScam(obj) {
    return {
        riskLevel: oneOf(obj.riskLevel, ['low', 'medium', 'high']) ?? 'medium',
        signals: stringList(obj.signals, 8),
        advisory: true,
    };
}
