import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadNotes, readFilters, readViews, validSort, writeFilters, writeTitles, writeViews } from './io'
import type { Filters, Note } from './model'
import { countLabel, filterNotes } from './model'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState(readFilters)
  const { query, topic, sort } = filters
  const [notes, setNotes] = useState<Note[]>()
  const [failed, setFailed] = useState(false)
  const [views, setViews] = useState(readViews)
  const [viewName, setViewName] = useState('')
  const [viewError, setViewError] = useState('')
  const [selected, setSelected] = useState(() => new Set<string>())
  const [starred, setStarred] = useState(() => new Set<string>())
  const [starredOnly, setStarredOnly] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [titleError, setTitleError] = useState('')
  const [undo, setUndo] = useState<Note | null>(null)
  const matches = filterNotes(notes ?? [], query, topic, sort)
    .filter(note => !starredOnly || starred.has(note.id))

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

  useEffect(() => {
    if (editingId !== null) titleInput.current?.focus()
  }, [editingId])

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
      if (next.has(note.id)) next.delete(note.id)
      else next.add(note.id)
      return next
    })
  }

  function selectVisible() {
    setSelected(current => new Set([...current, ...matches.map(note => note.id)]))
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

  function editTitle() {
    if (selected.size !== 1) return
    const note = notes?.find(note => selected.has(note.id))
    if (!note) return
    setEditingId(note.id)
    setDraft(note.title)
    setTitleError('')
    titleInput.current?.focus()
  }

  function closeEditor() {
    setEditingId(null)
    setDraft('')
    setTitleError('')
    if (selected.size === 1) editButton.current?.focus()
    else search.current?.focus()
  }

  function persistTitle(id: string, title: string) {
    if (!notes) return false
    const next = notes.map(note => note.id === id ? { ...note, title } : note)
    try {
      writeTitles(next)
    } catch {
      setTitleError('Save failed')
      return false
    }
    setNotes(next)
    setTitleError('')
    return true
  }

  function saveTitle() {
    const note = notes?.find(note => note.id === editingId)
    if (!notes || !note) return
    const title = draft.trim()
    if (!title) {
      setTitleError('Title required')
      return
    }
    if (notes.some(other => other.id !== note.id && other.title.toLowerCase() === title.toLowerCase())) {
      setTitleError('Title exists')
      return
    }
    if (title !== note.title) {
      if (!persistTitle(note.id, title)) return
      setUndo(note)
    }
    closeEditor()
  }

  function undoEdit() {
    if (!undo || !persistTitle(undo.id, undo.title)) return
    setUndo(null)
    if (editingId !== null) closeEditor()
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
            <strong>{selected.size} selected</strong>
            <button type="button" onClick={selectVisible}>Select visible</button>
            <button type="button" onClick={() => setSelected(new Set<string>())}>Clear selection</button>
            <button type="button" onClick={starSelected}>Star selected</button>
            <label>
              <input type="checkbox" checked={starredOnly}
                onChange={event => setStarredOnly(event.target.checked)} />
              Starred only
            </label>
            <button type="button" ref={editButton} disabled={selected.size !== 1}
              onClick={editTitle}>Edit title</button>
            <button type="button" disabled={undo === null} onClick={undoEdit}>Undo edit</button>
          </div>
          {editingId !== null && (
            <form className="filters title-editor" onSubmit={event => {
              event.preventDefault()
              saveTitle()
            }}>
              <label>New title
                <input type="text" ref={titleInput} value={draft}
                  aria-describedby={titleError ? 'title-error' : undefined}
                  aria-invalid={titleError === 'Title required' || titleError === 'Title exists'}
                  onChange={event => {
                    setDraft(event.target.value)
                    setTitleError('')
                  }} />
              </label>
              <button type="submit">Save title</button>
              <button type="button" onClick={closeEditor}>Cancel</button>
            </form>
          )}
          {titleError && <p id="title-error" role="alert">{titleError}</p>}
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
          <li key={note.id}>
            <input type="checkbox" aria-label={`Select ${note.title}`}
              checked={selected.has(note.id)} onChange={() => toggleSelection(note)} />
            {note.title}
            {starred.has(note.id) && (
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
