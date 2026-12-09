import { getFunctions, httpsCallable } from 'firebase/functions'

/**
 * Thin wrapper around the `ai` callable (asia-southeast1). The AI never decides
 * eligibility, ranking or approval; callers must show results for confirmation.
 */
export type AiTask =
  'parsePreferences' | 'listingDescription' | 'explainMatch' | 'scamCheck'

export interface SuggestedPreferences {
  area?: string
  minBudget?: number
  maxBudget?: number
  isStudent?: boolean
  occupation?: 'Student' | 'Job holder' | 'Family' | 'Other'
  smoking?: 'No' | 'Yes' | 'Outside only'
  cleanliness?: number
  guests?: number
  noise?: number
  moveIn?: string
}

export interface ParsePreferencesResult {
  suggested: SuggestedPreferences
  notes: string[]
  requiresConfirmation: true
}

export interface DescriptionResult {
  english: string
  banglaSummary: string
  wordCount: number
}

export interface ExplainResult {
  explanation: string
}

export interface ScamResult {
  riskLevel: 'low' | 'medium' | 'high'
  signals: string[]
  advisory: true
}

let callable: ReturnType<typeof httpsCallable> | null = null

function aiCallable() {
  callable ??= httpsCallable(getFunctions(undefined, 'asia-southeast1'), 'ai')
  return callable
}

async function call<T>(
  task: AiTask,
  payload: Record<string, unknown>,
): Promise<T> {
  const res = await aiCallable()({ task, payload })
  return res.data as T
}

export const aiParsePreferences = (text: string) =>
  call<ParsePreferencesResult>('parsePreferences', { text })

export const aiListingDescription = (facts: Record<string, unknown>) =>
  call<DescriptionResult>('listingDescription', { facts })

export const aiExplainMatch = (breakdown: Record<string, unknown>) =>
  call<ExplainResult>('explainMatch', { breakdown })

/** Administrators only. Advisory output, never an approval decision. */
export const aiScamCheck = (text: string) =>
  call<ScamResult>('scamCheck', { text })
