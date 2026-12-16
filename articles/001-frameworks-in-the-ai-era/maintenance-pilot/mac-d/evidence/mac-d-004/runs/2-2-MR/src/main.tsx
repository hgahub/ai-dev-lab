import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadNotes, readFilters, readViews, validSort, writeFilters, writeViews } from './io'
import type { Filters, Note } from './model'
import { countLabel, filterNotes } from './model'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState(readFilters)
  const { query, topic, sort } = filters
  const [notes, setNotes] = useState<Note[]>()
  const [failed, setFailed] = useState(false)
  const [views, setViews] = useState(readViews)
  const [viewName, setViewName] = useState('')
  const [viewError, setViewError] = useState('')
  const [selected, setSelected] = useState(() => new Set<Note>())
  const [starred, setStarred] = useState(() => new Set<Note>())
  const [starredOnly, setStarredOnly] = useState(false)
  const matches = filterNotes(notes ?? [], query, topic, sort)
    .filter(note => !starredOnly || starred.has(note))

  async function load() {
    setFailed(false)
    try {
      setNotes(await loadNotes())
    } catch {
      setFailed(true)
    }
  }

  useEffect(() => { void load() }, [])

  useEffect(() => {
    function restore() {
      setFilters(readFilters())
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function update(next: Filters, push = false) {
    setFilters(next)
    writeFilters(next, push)
  }

  function reset() {
    update({ query: '', topic: '', sort: '' })
    setStarredOnly(false)
    search.current?.focus()
  }

  function retry() {
    search.current?.focus()
    void load()
  }

  function toggleSelection(note: Note) {
    setSelected(current => {
      const next = new Set(current)
      if (next.has(note)) next.delete(note)
      else next.add(note)
      return next
    })
  }

  function selectVisible() {
    setSelected(current => new Set([...current, ...matches]))
  }

  function clearSelection() {
    setSelected(new Set())
  }

  function starSelected() {
    setStarred(current => new Set([...current, ...selected]))
  }

  function saveView() {
    const name = viewName.trim()
    if (!name) {
      setViewError('Name required')
      return
    }
    const saved = { name, ...filters }
    const next = views.some(view => view.name === name)
      ? views.map(view => view.name === name ? saved : view)
      : [...views, saved]
    try {
      writeViews(next)
      setViews(next)
      setViewName('')
      setViewError('')
    } catch {
      setViewError('Could not save view.')
    }
  }

  function recallView(name: string) {
    const view = views.find(view => view.name === name)
    if (!view) return
    update({ query: view.query, topic: view.topic, sort: view.sort }, true)
  }

  const message = notes ? countLabel(matches.length) : failed ? '' : 'Loading…'
  return (
    <>
      <div className="filters">
        <label>Search
          <input type="search" placeholder="Find a title" ref={search}
            value={query} onChange={event => update({ ...filters, query: event.target.value })} />
        </label>
        <label>Topic
          <select value={topic} onChange={event => update({ ...filters, topic: event.target.value })}>
            <option value="">All topics</option>
            <option>Sky</option>
            <option>Water</option>
            <option>Land</option>
          </select>
        </label>
        <button type="button" onClick={reset}>Reset</button>
      </div>
      {notes && (
        <>
          <div className="filters views">
            <label>Sort
              <select value={sort} onChange={event => update({ ...filters, sort: validSort(event.target.value) })}>
                <option value="">Original order</option>
                <option value="asc">Title A–Z</option>
                <option value="desc">Title Z–A</option>
              </select>
            </label>
            <label>View name
              <input type="text" value={viewName} onChange={event => {
                setViewName(event.target.value)
                setViewError('')
              }} />
            </label>
            <button type="button" onClick={saveView}>Save view</button>
            <label className="saved-views">Saved views
              <select value="" onChange={event => recallView(event.target.value)}>
                <option value=""></option>
                {views.map(view => (
                  <option key={view.name} value={view.name}>{view.name}</option>
                ))}
              </select>
            </label>
          </div>
          {viewError && <p role="alert">{viewError}</p>}
          <div className="selection">
            <div className="selection-summary">
              <span>{selected.size} selected</span>
              <label>
                <input type="checkbox" checked={starredOnly}
                  onChange={event => setStarredOnly(event.target.checked)} />
                Starred only
              </label>
            </div>
            <div className="selection-actions">
              <button type="button" onClick={selectVisible}>Select visible</button>
              <button type="button" onClick={clearSelection}>Clear selection</button>
              <button type="button" onClick={starSelected}>Star selected</button>
            </div>
          </div>
        </>
      )}
      <p role="status" aria-live="polite">{message}</p>
      {failed && (
        <div>
          <p role="alert">Could not load notes.</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}
      <ul aria-label="Notes">
        {matches.map(note => (
          <li key={note.title}>
            <input type="checkbox" aria-label={`Select ${note.title}`}
              checked={selected.has(note)} onChange={() => toggleSelection(note)} />
            {note.title}
            {starred.has(note) && (
              <svg className="star" role="img" aria-label="Starred" viewBox="0 0 24 24">
                <path d="M12 2l3.09 6.26 6.91 1-5 4.88 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.26l6.91-1z" />
              </svg>
            )}
            <span>{note.topic}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Notebook />)
