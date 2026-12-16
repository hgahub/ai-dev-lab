import type { Note } from './model'

export type Filters = {
  query: string
  topic: string
  sort: string
}

const storageKey = 'field-notes.saved-views'

function normalizeFilters(query: string, topic: string, sort: string): Filters {
  return {
    query,
    topic: ['Sky', 'Water', 'Land'].includes(topic) ? topic : '',
    sort: sort === 'asc' || sort === 'desc' ? sort : ''
  }
}

export function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  return normalizeFilters(
    params.get('q') ?? '',
    params.get('topic') ?? '',
    params.get('sort') ?? ''
  )
}

export function writeFilters({ query, topic, sort }: Filters, push = false) {
  const url = new URL(location.href)
  for (const [key, value] of Object.entries({ q: query, topic, sort })) {
    if (value) url.searchParams.set(key, value)
    else url.searchParams.delete(key)
  }
  if (push) history.pushState(null, '', url)
  else history.replaceState(null, '', url)
}

export function readViews(): Map<string, Filters> {
  const views = new Map<string, Filters>()
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(stored)) return views
    for (const entry of stored) {
      if (!Array.isArray(entry)) continue
      const [name, filters] = entry
      if (typeof name !== 'string' || !name.trim() || !filters) continue
      const { query, topic, sort } = filters
      if (typeof query === 'string' && typeof topic === 'string' && typeof sort === 'string') {
        views.set(name.trim(), normalizeFilters(query, topic, sort))
      }
    }
  } catch {
    // Keep the catalog usable when storage is unavailable or malformed.
  }
  return views
}

export function writeViews(views: Map<string, Filters>) {
  localStorage.setItem(storageKey, JSON.stringify([...views]))
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  return response.json()
}
