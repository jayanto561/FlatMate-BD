/** Validates model replies before they reach the app. Anything unexpected is dropped or rejected. */

export const PREFERENCE_DISCLAIMER =
  'This percentage measures preference alignment only. It is not a prediction of whether living together will work out.'

const clampInt = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
    ? v
    : undefined
const shortString = (v: unknown, max = 120) =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined
const oneOf = <T extends string>(v: unknown, allowed: readonly T[]) =>
  (allowed as readonly string[]).includes(v as string) ? (v as T) : undefined
const stringList = (v: unknown, max: number, itemMax = 160) =>
  Array.isArray(v)
    ? v
        .filter((x): x is string => typeof x === 'string')
        .map((x) => x.trim().slice(0, itemMax))
        .filter(Boolean)
        .slice(0, max)
    : []

export function parseJsonReply(raw: string): Record<string, unknown> {
  const trimmed = raw.trim().replace(/^```(?:json)?\s*|\s*```$/g, '')
  let value: unknown
  try {
    value = JSON.parse(trimmed)
  } catch {
    throw new Error('The assistant reply was not valid JSON.')
  }
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('The assistant reply had the wrong shape.')
  return value as Record<string, unknown>
}

export function validatePreferences(obj: Record<string, unknown>) {
  const s = (obj.suggested ?? {}) as Record<string, unknown>
  const budget = (v: unknown) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1_000_000
      ? Math.round(v)
      : undefined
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
    ] as const),
    smoking: oneOf(s.smoking, ['No', 'Yes', 'Outside only'] as const),
    cleanliness: clampInt(s.cleanliness, 0, 4),
    guests: clampInt(s.guests, 0, 4),
    noise: clampInt(s.noise, 0, 4),
    moveIn:
      typeof s.moveIn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.moveIn)
        ? s.moveIn
        : undefined,
  }
  return {
    suggested,
    notes: stringList(obj.notes, 5),
    requiresConfirmation: true as const,
  }
}

export function validateDescription(obj: Record<string, unknown>) {
  const english = shortString(obj.english, 1200)
  if (!english) throw new Error('The assistant did not return a description.')
  return {
    english,
    banglaSummary: shortString(obj.banglaSummary, 400) ?? '',
    wordCount: english.split(/\s+/).length,
  }
}

export function validateExplanation(obj: Record<string, unknown>) {
  let explanation = shortString(obj.explanation, 800) ?? ''
  if (!/preference alignment/i.test(explanation))
    explanation = `${explanation}${explanation ? ' ' : ''}${PREFERENCE_DISCLAIMER}`
  return { explanation }
}

export function validateScam(obj: Record<string, unknown>) {
  return {
    riskLevel:
      oneOf(obj.riskLevel, ['low', 'medium', 'high'] as const) ?? 'medium',
    signals: stringList(obj.signals, 8),
    advisory: true as const,
  }
}
