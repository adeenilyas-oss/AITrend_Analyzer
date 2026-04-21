import OpenAI from 'openai'

export type RetrievedForReasoning = {
  index: number
  id: string
  platform: string
  source: string
  content: string
  url: string | null
  similarity: number
  posted_at: string
}

export type SubsetReasoning = {
  key_claims: string[]
  gaps_or_uncertainty: string
  passage_indices_used: number[]
  structured_answer: string
}

/**
 * Agent-style reasoning over ONLY the retrieved subset (not the full DB).
 * PageIndex cloud SDK is document/PDF oriented; this step gives the same product behavior:
 * structured reasoning trace → final polished answer.
 */
export async function reasonOverRetrievedSubset(
  openai: OpenAI,
  userQuestion: string,
  posts: RetrievedForReasoning[]
): Promise<SubsetReasoning> {
  const passages = posts
    .map(
      (p) =>
        `[${p.index}] (${p.platform} · @${p.source} · posted ${p.posted_at})\n${p.content.slice(0, 3500)}`
    )
    .join('\n\n---\n\n')

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.2,
    max_tokens: 900,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You are a retrieval reasoning layer. You ONLY use the numbered passages provided.
Return JSON with keys:
- key_claims: string[] (short bullets grounded in passages)
- gaps_or_uncertainty: string (what is not supported by passages)
- passage_indices_used: number[] (subset of passage indices you relied on)
- structured_answer: string (a tight answer draft that cites passage indices like [3] where appropriate)`,
      },
      {
        role: 'user',
        content: `Question:\n${userQuestion}\n\nPassages:\n${passages}`,
      },
    ],
  })

  const raw = completion.choices[0]?.message?.content
  if (!raw) {
    throw new Error('Reasoning model returned empty content')
  }

  const parsed = JSON.parse(raw) as SubsetReasoning
  if (!Array.isArray(parsed.key_claims)) parsed.key_claims = []
  if (!Array.isArray(parsed.passage_indices_used)) parsed.passage_indices_used = []
  if (typeof parsed.gaps_or_uncertainty !== 'string') parsed.gaps_or_uncertainty = ''
  if (typeof parsed.structured_answer !== 'string') parsed.structured_answer = ''
  return parsed
}

export async function polishFinalAnswer(
  openai: OpenAI,
  userQuestion: string,
  reasoning: SubsetReasoning,
  posts: RetrievedForReasoning[]
): Promise<string> {
  const idMap = posts
    .map((p) => `- [${p.index}] id=${p.id} (${p.platform} @${p.source})`)
    .join('\n')

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0.4,
    max_tokens: 700,
    messages: [
      {
        role: 'system',
        content:
          'You are an AI trend analyst for a SaaS dashboard. Write a clear, confident final answer for the user. Ground claims in the reasoning trace; do not invent facts beyond it. Prefer short paragraphs and bullets when helpful.',
      },
      {
        role: 'user',
        content: `Question: ${userQuestion}

Reasoning trace (JSON):
${JSON.stringify(reasoning, null, 2)}

Passage index → post id map:
${idMap}

Write the final user-facing answer.`,
      },
    ],
  })

  return completion.choices[0]?.message?.content?.trim() || 'Unable to generate answer.'
}
