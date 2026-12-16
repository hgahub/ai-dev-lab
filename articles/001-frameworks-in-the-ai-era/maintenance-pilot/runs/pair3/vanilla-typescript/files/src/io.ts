import type { Filters, Note } from './model'

const viewsKey = 'field-notes.saved-views'

function normalizeFilters(query: unknown, topic: unknown, sort: unknown): Filters {
  return {
    query: typeof query === 'string' ? query : '',
    topic: topic === 'Sky' || topic === 'Water' || topic === 'Land' ? topic : '',
    sort: sort === 'asc' || sort === 'desc' ? sort : ''
  }
}

export function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  return normalizeFilters(params.get('q'), params.get('topic'), params.get('sort'))
}

export function writeFilters(filters: Filters, mode: 'replace' | 'push' = 'replace') {
  const url = new URL(location.href)
  const values = { q: filters.query, topic: filters.topic, sort: filters.sort }
  for (const [key, value] of Object.entries(values)) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  if (mode === 'push') history.pushState(null, '', url)
  else history.replaceState(null, '', url)
}

export function readViews(): Map<string, Filters> {
  const views = new Map<string, Filters>()
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(viewsKey) ?? '[]')
    if (!Array.isArray(stored)) return views
    for (const entry of stored) {
      if (!Array.isArray(entry)) continue
      const [name, filters] = entry
      if (typeof name !== 'string' || !name.trim() || !filters || typeof filters !== 'object') continue
      views.set(name.trim(), normalizeFilters(filters.query, filters.topic, filters.sort))
    }
  } catch {
    // The catalog remains usable if storage is unavailable or malformed.
  }
  return views
}

export function writeViews(views: Map<string, Filters>) {
  localStorage.setItem(viewsKey, JSON.stringify([...views]))
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  return response.json()
}
