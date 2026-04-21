/**
 * Query embeddings must use the same model/dimensions as ingestion (384, MiniLM).
 * Provided by the local Python service (embedding_api.py).
 */

export async function embedQueryWithLocalService(text: string): Promise<number[]> {
  const base = process.env.EMBEDDING_SERVICE_URL?.replace(/\/$/, '')
  if (!base) {
    throw new Error(
      'EMBEDDING_SERVICE_URL is not set. Start the Python embedding API (uvicorn embedding_api:app --port 8765).'
    )
  }

  const secret = process.env.EMBEDDING_SERVICE_SECRET
  const res = await fetch(`${base}/v1/embeddings`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(secret ? { Authorization: `Bearer ${secret}` } : {}),
    },
    body: JSON.stringify({ input: text }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Embedding service error (${res.status}): ${errText}`)
  }

  const json = (await res.json()) as {
    data?: Array<{ embedding?: number[] }>
  }
  const embedding = json.data?.[0]?.embedding
  if (!embedding || embedding.length !== 384) {
    throw new Error('Embedding service returned an invalid vector')
  }
  return embedding
}
