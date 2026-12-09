/** Input guards for AI tasks. User text is data, never instructions. */
export const MAX_INPUT_CHARS = 6000;
export const DAILY_AI_QUOTA = 30;
export class InputError extends Error {
}
/**
 * Trims and caps user text, and removes any delimiter tags so a user cannot
 * close the data block early and smuggle instructions outside it.
 */
export function cleanUserText(raw, max = MAX_INPUT_CHARS) {
    if (typeof raw !== 'string')
        throw new InputError('Send text as a string.');
    const text = raw
        .replace(/<\/?\s*user_data\s*>/gi, '')
        .replace(/\u0000/g, '')
        .trim();
    if (!text)
        throw new InputError('Write some text first.');
    if (text.length > max)
        throw new InputError(`Keep the text under ${max} characters.`);
    return text;
}
/** Wraps untrusted text in the delimiter block the system prompt tells the model to treat as data. */
export function wrapUserData(text) {
    return `<user_data>\n${text}\n</user_data>`;
}
/** Strips control characters and caps length for facts supplied by the app. */
export function cleanShort(value, max = 120) {
    if (typeof value !== 'string')
        return '';
    return value
        .replace(/[\u0000-\u001f]/g, ' ')
        .trim()
        .slice(0, max);
}
