import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadNotes, readFilters, readViews, writeFilters, writeViews } from './io'
import type { Filters, Note, Sort } from './model'
import { countLabel, filterNotes } from './model'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState(readFilters)
  const { query, topic, sort } = filters
  const [notes, setNotes] = useState<Note[]>()
  const [failed, setFailed] = useState(false)
  const [views, setViews] = useState(readViews)
  const [viewName, setViewName] = useState('')
  const [selectedView, setSelectedView] = useState('')
  const [viewError, setViewError] = useState('')
  const matches = filterNotes(notes ?? [], query, topic, sort)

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
      setSelectedView('')
      setViewError('')
    }
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  function update(next: Filters) {
    setFilters(next)
    setSelectedView('')
    writeFilters(next)
  }

  function reset() {
    update({ query: '', topic: '', sort: '' })
    setViewError('')
    search.current?.focus()
  }

  function retry() {
    search.current?.focus()
    void load()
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
      setViewName(name)
      setViewError('')
    } catch {
      setViewError('Could not save view.')
    }
  }

  function recallView(name: string) {
    setSelectedView(name)
    const view = views.find(view => view.name === name)
    if (!view) return
    const next = { query: view.query, topic: view.topic, sort: view.sort }
    setFilters(next)
    setViewError('')
    writeFilters(next, true)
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
              <select value={sort} onChange={event => update({ ...filters, sort: event.target.value as Sort })}>
                <option value="">Original order</option>
                <option value="asc">Title A–Z</option>
                <option value="desc">Title Z–A</option>
              </select>
            </label>
            <label>View name
              <input type="text" value={viewName}
                onChange={event => {
                  setViewName(event.target.value)
                  setViewError('')
                }} />
            </label>
            <button type="button" onClick={saveView}>Save view</button>
            <label className="saved-views">Saved views
              <select value={selectedView} onChange={event => recallView(event.target.value)}
                onBlur={() => setSelectedView('')}>
                <option value=""></option>
                {views.map(view => (
                  <option key={view.name} value={view.name}>{view.name}</option>
                ))}
              </select>
            </label>
          </div>
          {viewError && <p role="alert">{viewError}</p>}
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
          <li key={note.title}>{note.title}<span>{note.topic}</span></li>
        ))}
      </ul>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<Notebook />)
