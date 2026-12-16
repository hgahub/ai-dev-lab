import type { Filters, Note, SavedView, Sort } from './model'

const viewsKey = 'field-notes.saved-views'
const titlesKey = 'field-notes.titles'

function validTopic(topic: string) {
  return ['Sky', 'Water', 'Land'].includes(topic) ? topic : ''
}

export function validSort(sort: string | null): Sort {
  return sort === 'asc' || sort === 'desc' ? sort : ''
}

export function readFilters(): Filters {
  const params = new URLSearchParams(location.search)
  return {
    query: params.get('q') ?? '',
    topic: validTopic(params.get('topic') ?? ''),
    sort: validSort(params.get('sort'))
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
    const stored: unknown = JSON.parse(localStorage.getItem(viewsKey) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored.filter((view): view is SavedView =>
      view !== null && typeof view === 'object' &&
      typeof view.name === 'string' && view.name.trim() !== '' &&
      view.name === view.name.trim() && typeof view.query === 'string' &&
      typeof view.topic === 'string' && validTopic(view.topic) === view.topic &&
      typeof view.sort === 'string' && validSort(view.sort) === view.sort
    )
  } catch {
    return []
  }
}

export function writeViews(views: SavedView[]) {
  localStorage.setItem(viewsKey, JSON.stringify(views))
}

function readTitles(): Map<string, string> {
  const titles = new Map<string, string>()
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(titlesKey) ?? '{}')
    if (stored && typeof stored === 'object' && !Array.isArray(stored)) {
      for (const [id, title] of Object.entries(stored)) {
        if (typeof title === 'string' && title.trim()) titles.set(id, title.trim())
      }
    }
  } catch {
    return titles
  }
  return titles
}

export function writeTitles(notes: Note[]) {
  const titles = Object.fromEntries(
    notes.filter(note => note.title !== note.id).map(note => [note.id, note.title])
  )
  localStorage.setItem(titlesKey, JSON.stringify(titles))
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  const catalog: { title: string; topic: string }[] = await response.json()
  const titles = readTitles()
  return catalog.map(({ title, topic }) => ({
    id: title,
    title: titles.get(title) ?? title,
    topic
  }))
}
