export type Note = { title: string; topic: string }
export type Sort = '' | 'asc' | 'desc'
export type Filters = { query: string; topic: string; sort: Sort }
export type SavedView = Filters & { name: string }

export function filterNotes<T extends Note>(notes: T[], query: string, topic: string, sort: Sort = '') {
  const term = query.trim().toLowerCase()
  const matches = notes.filter(note =>
    note.title.toLowerCase().includes(term) && (!topic || note.topic === topic)
  )
  if (sort) {
    const direction = sort === 'asc' ? 1 : -1
    matches.sort((a, b) => direction * a.title.localeCompare(b.title, 'en'))
  }
  return matches
}

export function countLabel(count: number) {
  return count ? `${count} ${count === 1 ? 'note' : 'notes'}` : '0 notes · No matches'
}
