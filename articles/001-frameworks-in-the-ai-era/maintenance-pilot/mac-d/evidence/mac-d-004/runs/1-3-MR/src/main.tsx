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
  const [selected, setSelected] = useState<Set<Note>>(() => new Set())
  const [starred, setStarred] = useState<Set<Note>>(() => new Set())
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

  function toggleSelection(note: Note, checked: boolean) {
    setSelected(current => {
      const next = new Set(current)
      if (checked) next.add(note)
      else next.delete(note)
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
            <span>{selected.size} selected</span>
            <button type="button" onClick={selectVisible}>Select visible</button>
            <button type="button" onClick={clearSelection}>Clear selection</button>
            <button type="button" onClick={starSelected}>Star selected</button>
            <label>
              <input type="checkbox" checked={starredOnly}
                onChange={event => setStarredOnly(event.target.checked)} />
              Starred only
            </label>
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
          <li key={note.title} className={starred.has(note) ? 'starred' : undefined}>
            <input type="checkbox" aria-label={`Select ${note.title}`}
              aria-description={starred.has(note) ? 'Starred' : undefined}
              checked={selected.has(note)}
              onChange={event => toggleSelection(note, event.target.checked)} />
            {note.title}<span>{note.topic}</span>
          </li>
        ))}
      </ul>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Notebook />)
