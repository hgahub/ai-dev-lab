import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadNotes, readFilters, writeFilters } from './io'
import type { Note } from './model'
import { countLabel, filterNotes } from './model'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const [{ query, topic }, setFilters] = useState(readFilters)
  const [notes, setNotes] = useState<Note[]>()
  const [failed, setFailed] = useState(false)
  const matches = filterNotes(notes ?? [], query, topic)

  async function load() {
    setFailed(false)
    try {
      setNotes(await loadNotes())
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => { void load() }, [])

  function update(query: string, topic: string) {
    setFilters({ query, topic })
    writeFilters(query, topic)
  }

  function reset() {
    update('', '')
    search.current?.focus()
  }

  function retry() {
    search.current?.focus()
    void load()
  }

  const message = notes ? countLabel(matches.length) : failed ? '' : 'Loading…'
  return (
    <>
      <div className="filters">
        <label>Search
          <input type="search" placeholder="Find a title" ref={search}
            value={query} onChange={event => update(event.target.value, topic)} />
        </label>
        <label>Topic
          <select value={topic} onChange={event => update(query, event.target.value)}>
            <option value="">All topics</option>
            <option>Sky</option>
            <option>Water</option>
            <option>Land</option>
          </select>
        </label>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      <p role="status" aria-live="polite">{message}</p>
      {failed && (
        <div>
          <p role="alert">Could not load notes.</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}
      <ul aria-label="Notes">
        {matches.map(note => (
          <li key={note.title}>{note.title}<span>{note.topic}</span></li>
        ))}
      </ul>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Notebook />)
