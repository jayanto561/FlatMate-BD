import { buildPrompt } from './prompts.js';
import { callClaude } from './anthropic.js';
import { parseJsonReply, validateDescription, validateExplanation, validatePreferences, validateScam, } from './validate.js';
import { cleanShort, cleanUserText } from './guard.js';
/** Builds the cleaned data string for a task. Throws InputError-style errors on bad input. */
export function dataForTask(task, payload) {
    switch (task) {
        case 'parsePreferences':
        case 'scamCheck':
            return cleanUserText(payload.text);
        case 'listingDescription': {
            const f = (payload.facts ?? {});
            const facts = {
                title: cleanShort(f.title, 120),
                area: cleanShort(f.area, 120),
                rent: Number(f.rent) || 0,
                utilities: f.utilities == null ? null : Number(f.utilities) || 0,
                deposit: Number(f.deposit) || 0,
                rentBasis: cleanShort(f.rentBasis, 20),
                availableFrom: cleanShort(f.availableFrom, 10),
                rentalKind: cleanShort(f.rentalKind, 20),
                amenities: Array.isArray(f.amenities)
                    ? f.amenities
                        .map((a) => cleanShort(a, 40))
                        .filter(Boolean)
                        .slice(0, 20)
                    : [],
                tenantType: cleanShort(f.tenantType, 40),
                smokingRequirement: cleanShort(f.smokingRequirement, 30),
            };
            return JSON.stringify(facts);
        }
        case 'explainMatch': {
            const b = (payload.breakdown ?? {});
            const list = (v) => Array.isArray(v)
                ? v
                    .map((x) => cleanShort(x, 200))
                    .filter(Boolean)
                    .slice(0, 12)
                : [];
            return JSON.stringify({
                score: typeof b.score === 'number' ? b.score : null,
                coverage: typeof b.coverage === 'number' ? b.coverage : null,
                reasons: list(b.reasons),
                differences: list(b.differences),
                unknown: list(b.unknown),
                commuteKm: typeof b.commuteKm === 'number' ? b.commuteKm : null,
                commuteMin: typeof b.commuteMin === 'number' ? b.commuteMin : null,
            });
        }
    }
}
/** Runs one task on already-cleaned data: prompt, model call, strict validation. */
export async function runTask(task, data, apiKey, fetchImpl) {
    const prompt = buildPrompt(task, data);
    const raw = await callClaude({
        apiKey,
        system: prompt.system,
        user: prompt.user,
        fetchImpl,
    });
    const obj = parseJsonReply(raw);
    switch (task) {
        case 'parsePreferences':
            return validatePreferences(obj);
        case 'listingDescription':
            return validateDescription(obj);
        case 'explainMatch':
            return validateExplanation(obj);
        case 'scamCheck':
            return validateScam(obj);
    }
}
