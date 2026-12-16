export type Note = { title: string; topic: string }

export type Filters = {
  query: string
  topic: string
  sort: '' | 'asc' | 'desc'
}

export function filterNotes(notes: Note[], query: string, topic: string) {
  const term = query.trim().toLowerCase()
  return notes.filter(note =>
    note.title.toLowerCase().includes(term) && (!topic || note.topic === topic)
  )
}

export function countLabel(count: number) {
  return count ? `${count} ${count === 1 ? 'note' : 'notes'}` : '0 notes · No matches'
}
