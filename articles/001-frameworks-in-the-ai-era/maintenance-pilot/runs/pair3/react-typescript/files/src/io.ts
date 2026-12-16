import type { Filters, Note, SavedView } from './model'

const viewsKey = 'field-notes.saved-views'

function validTopic(topic: string) {
  return ['Sky', 'Water', 'Land'].includes(topic) ? topic : ''
}

function validSort(sort: string) {
  return sort === 'asc' || sort === 'desc' ? sort : ''
}

export function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  return {
    query: params.get('q') ?? '',
    topic: validTopic(params.get('topic') ?? ''),
    sort: validSort(params.get('sort') ?? '')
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
  else history.replaceState(history.state, '', url)
}

export function readViews(): SavedView[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(viewsKey) ?? '[]')
    if (!Array.isArray(stored)) return []
    const views = new Map<string, SavedView>()
    for (const item of stored) {
      if (!item || typeof item.name !== 'string' || typeof item.query !== 'string'
        || typeof item.topic !== 'string' || typeof item.sort !== 'string') continue
      const name = item.name.trim()
      if (name) {
        views.set(name, {
          name,
          query: item.query,
          topic: validTopic(item.topic),
          sort: validSort(item.sort)
        })
      }
    }
    return [...views.values()]
  } catch {
    return []
  }
}

export function writeViews(views: SavedView[]) {
  localStorage.setItem(viewsKey, JSON.stringify(views))
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  return response.json()
}
