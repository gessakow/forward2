/** Proxied Anthropic Messages API — never send API keys from the client. */
export async function postClaude(body: Record<string, unknown>): Promise<Response> {
  return fetch('/api/claude', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}
