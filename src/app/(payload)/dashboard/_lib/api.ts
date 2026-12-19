export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function parseError(response: Response): Promise<string> {
  const data = (await response.json().catch(() => ({}))) as {
    errors?: Array<{ message?: string }>
    message?: string
  }
  return data.errors?.[0]?.message || data.message || `Request failed (${response.status})`
}

export async function saveCollectionDoc<T>(
  collection: string,
  id: string | null,
  payload: Record<string, unknown>,
): Promise<T> {
  const url = id ? `/api/${collection}/${id}` : `/api/${collection}`
  const method = id ? 'PATCH' : 'POST'
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error(await parseError(response))
  }
  const result = (await response.json()) as { doc?: T }
  return (result.doc ?? result) as T
}

export async function deleteCollectionDoc(collection: string, id: string): Promise<void> {
  const response = await fetch(`/api/${collection}/${id}`, { method: 'DELETE' })
  if (!response.ok) {
    throw new Error(await parseError(response))
  }
}

export async function saveGlobalDoc<T>(slug: string, payload: Record<string, unknown>): Promise<T> {
  const response = await fetch(`/api/globals/${slug}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error(await parseError(response))
  }
  const result = (await response.json()) as { result?: T }
  return (result.result ?? result) as T
}
