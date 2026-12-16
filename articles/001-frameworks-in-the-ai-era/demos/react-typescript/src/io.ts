import type { Note } from './model'

export function readFilters() {
  const params = new URLSearchParams(location.search)
  const topic = params.get('topic') ?? ''
  return {
    query: params.get('q') ?? '',
    topic: ['Sky', 'Water', 'Land'].includes(topic) ? topic : ''
  }
}

export function writeFilters(query: string, topic: string) {
  const url = new URL(location.href)
  if (query) url.searchParams.set('q', query)
  else url.searchParams.delete('q')
  if (topic) url.searchParams.set('topic', topic)
  else url.searchParams.delete('topic')
  history.replaceState(null, '', url)
}

export async function loadNotes(): Promise<Note[]> {
  const response = await fetch('/catalog.json')
  if (!response.ok) throw new Error('Catalog unavailable')
  return response.json()
}
