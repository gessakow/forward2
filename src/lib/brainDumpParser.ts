import type { Domain } from '../types'
import { postClaude } from './claudeClient'

export type ParsedDraft = {
  text: string
  domain: Domain
  project: string
}

const SYSTEM_PROMPT = `You are a task parser for a productivity app.
The user will write a brain dump of everything on their mind.
Extract every distinct task. For each task infer:
  - domain: "Work" or "Home" based on context
  - project: a short category label that groups related tasks

Rules:
- Split compound sentences into individual actionable tasks
- Each task must be actionable (a thing to do, not a state)
- Minimum task length: 6 characters
- Deduplicate obvious repeats
- Project names should be concise (1-3 words max)
- Infer project names from context — do not use generic labels
  like "Task" or "Item". Use the actual subject matter.

Return ONLY a valid JSON array. No preamble, no markdown fences.
Format: [{"text":"...","domain":"Work","project":"..."}, ...]`

function stripJsonFences(s: string): string {
  let t = s.trim()
  if (t.startsWith('```')) {
    t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  }
  return t.trim()
}

function isDomain(v: unknown): v is Domain {
  return v === 'Work' || v === 'Home'
}

export async function parseBrainDumpWithClaude(dump: string): Promise<ParsedDraft[]> {
  const res = await postClaude({
    model: 'claude-haiku-4-5',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: dump }],
  })

  const rawJson = await res.json()

  if (!res.ok) {
    const msg =
      typeof rawJson?.error?.message === 'string'
        ? rawJson.error.message
        : typeof rawJson?.message === 'string'
          ? rawJson.message
          : `Claude request failed (${res.status})`
    throw new Error(msg)
  }

  const content = rawJson?.content
  if (!Array.isArray(content)) {
    throw new Error('Unexpected Claude response shape')
  }

  const textBlock = content.find(
    (b: { type?: string; text?: string }) => b?.type === 'text' && typeof b?.text === 'string',
  ) as { text: string } | undefined

  const rawText = textBlock?.text?.trim() ?? ''
  if (!rawText) {
    throw new Error('Empty response from Claude')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(stripJsonFences(rawText))
  } catch {
    throw new Error('Claude did not return valid JSON')
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Expected a JSON array of tasks')
  }

  const out: ParsedDraft[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue
    const o = item as Record<string, unknown>
    const text = typeof o.text === 'string' ? o.text.trim() : ''
    const project = typeof o.project === 'string' ? o.project.trim() : ''
    if (text.length < 6 || !project) continue
    if (!isDomain(o.domain)) continue
    out.push({ text, domain: o.domain, project })
  }

  if (out.length === 0) {
    throw new Error('No tasks could be parsed — try adding more detail')
  }

  return out
}
