import type { Filters, Note, SavedView } from './model'

const storageKey = 'field-notes.saved-views'

export function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  const topic = params.get('topic') ?? ''
  const sort = params.get('sort')
  return {
    query: params.get('q') ?? '',
    topic: ['Sky', 'Water', 'Land'].includes(topic) ? topic : '',
    sort: sort === 'asc' || sort === 'desc' ? sort : ''
  }
}

export function writeFilters({ query, topic, sort }: Filters, push = false) {
  const url = new URL(location.href)
  if (query) url.searchParams.set('q', query)
  else url.searchParams.delete('q')
  if (topic) url.searchParams.set('topic', topic)
  else url.searchParams.delete('topic')
  if (sort) url.searchParams.set('sort', sort)
  else url.searchParams.delete('sort')
  if (push) history.pushState(null, '', url)
  else history.replaceState(null, '', url)
}

export function readViews(): SavedView[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((view): view is SavedView =>
      view !== null && typeof view === 'object' &&
      typeof view.name === 'string' && view.name.trim().length > 0 &&
      typeof view.query === 'string' &&
      ['', 'Sky', 'Water', 'Land'].includes(view.topic) &&
      ['', 'asc', 'desc'].includes(view.sort)
    )
  } catch {
    return []
  }
}

export function writeViews(views: SavedView[]) {
  localStorage.setItem(storageKey, JSON.stringify(views))
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  return response.json()
}
