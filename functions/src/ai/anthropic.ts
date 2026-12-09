export const ANTHROPIC_MODEL = 'claude-sonnet-5-5'
const ENDPOINT = 'https://api.anthropic.com/v1/messages'

export interface ClaudeCall {
  apiKey: string
  system: string
  user: string
  maxTokens?: number
  fetchImpl?: typeof fetch
}

/** Calls the Messages API and returns the text of the first content block. */
export async function callClaude({
  apiKey,
  system,
  user,
  maxTokens = 700,
  fetchImpl = fetch,
}: ClaudeCall): Promise<string> {
  if (!apiKey) throw new Error('AI is not configured.')
  const res = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: maxTokens,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  })
  if (!res.ok) throw new Error(`AI service returned ${res.status}.`)
  const body = (await res.json()) as {
    content?: Array<{ type: string; text?: string }>
  }
  const text = body.content?.find((b) => b.type === 'text')?.text
  if (!text) throw new Error('AI service returned no text.')
  return text
}
