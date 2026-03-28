import type { VercelRequest, VercelResponse } from '@vercel/node'

/**
 * Proxies Anthropic Messages API. API key is read only on the server
 * (ANTHROPIC_API_KEY or VITE_ANTHROPIC_API_KEY in Vercel env — never import in client code).
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    res.status(204).end()
    return
  }

  if (req.method !== 'POST') {
    res.status(405).setHeader('Allow', 'POST, OPTIONS').json({ error: 'Method not allowed' })
    return
  }

  const apiKey = process.env.ANTHROPIC_API_KEY ?? process.env.VITE_ANTHROPIC_API_KEY
  if (!apiKey) {
    res.status(500).json({ error: 'Missing Anthropic API key on server' })
    return
  }

  try {
    const body =
      typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body ?? {}

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
    })

    const ct = r.headers.get('content-type') ?? 'application/json'
    res.status(r.status).setHeader('Content-Type', ct)
    const buf = Buffer.from(await r.arrayBuffer())
    res.send(buf)
  } catch (e) {
    res.status(500).json({ error: e instanceof Error ? e.message : 'Proxy error' })
  }
}
