import { useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import notes from './catalog.json'
import { countLabel, filterNotes } from './model'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')
  const matches = filterNotes(notes, query, topic)

  function reset() {
    setQuery('')
    setTopic('')
    search.current?.focus()
  }

  return (
    <>
      <div className="filters">
        <label>Search
          <input type="search" placeholder="Find a title" ref={search}
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <label>Topic
          <select value={topic} onChange={event => setTopic(event.target.value)}>
            <option value="">All topics</option>
            <option>Sky</option>
            <option>Water</option>
            <option>Land</option>
          </select>
        </label>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      <p role="status" aria-live="polite">{countLabel(matches.length)}</p>
      <ul aria-label="Notes">
        {matches.map(note => (
          <li key={note.title}>{note.title}<span>{note.topic}</span></li>
        ))}
      </ul>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Notebook />)
