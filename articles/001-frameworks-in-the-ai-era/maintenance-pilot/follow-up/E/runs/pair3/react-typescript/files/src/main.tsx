import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { loadNotes, readFilters, readViews, validSort, writeFilters, writeViews } from './io'
import type { Filters, Note } from './model'
import { countLabel, filterNotes } from './model'
import { readTitles, writeTitles } from './titles'

function Notebook() {
  const search = useRef<HTMLInputElement>(null)
  const titleInput = useRef<HTMLInputElement>(null)
  const editButton = useRef<HTMLButtonElement>(null)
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
  const [titles, setTitles] = useState(readTitles)
  const [editing, setEditing] = useState<Note | null>(null)
  const [draft, setDraft] = useState('')
  const [titleError, setTitleError] = useState('')
  const [undo, setUndo] = useState<{ note: Note; title: string } | null>(null)

  function currentTitle(note: Note) {
    return titles.get(note.title) ?? note.title
  }

  const catalog = (notes ?? []).map(note => ({
    note, title: currentTitle(note), topic: note.topic
  }))
  const matches = filterNotes(catalog, query, topic, sort)
    .filter(entry => !starredOnly || starred.has(entry.note))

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
    if (editing) titleInput.current?.focus()
  }, [editing])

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
    setSelected(current => new Set([...current, ...matches.map(entry => entry.note)]))
  }

  function starSelected() {
    setStarred(current => new Set([...current, ...selected]))
  }

  function editTitle() {
    if (selected.size !== 1) return
    const [note] = selected
    setEditing(note)
    setDraft(currentTitle(note))
    setTitleError('')
    titleInput.current?.focus()
  }

  function closeEditor() {
    setEditing(null)
    setDraft('')
    setTitleError('')
    if (selected.size === 1) editButton.current?.focus()
    else search.current?.focus()
  }

  function persistTitle(note: Note, title: string) {
    const next = new Map(titles)
    if (title === note.title) next.delete(note.title)
    else next.set(note.title, title)
    try {
      writeTitles(next)
      setTitles(next)
      return true
    } catch {
      setTitleError('Save failed')
      return false
    }
  }

  function saveTitle() {
    if (!editing) return
    const title = draft.trim()
    if (!title) {
      setTitleError('Title required')
      titleInput.current?.focus()
      return
    }
    if (catalog.some(entry => entry.note !== editing &&
      entry.title.toLowerCase() === title.toLowerCase())) {
      setTitleError('Title exists')
      titleInput.current?.focus()
      return
    }
    const previous = currentTitle(editing)
    if (title !== previous) {
      if (!persistTitle(editing, title)) return
      setUndo({ note: editing, title: previous })
    }
    closeEditor()
  }

  function undoEdit() {
    if (!undo || !persistTitle(undo.note, undo.title)) return
    setUndo(null)
    closeEditor()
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
            <strong>{selected.size} selected</strong>
            <button type="button" onClick={selectVisible}>Select visible</button>
            <button type="button" onClick={() => setSelected(new Set<Note>())}>Clear selection</button>
            <button type="button" onClick={starSelected}>Star selected</button>
            <label>
              <input type="checkbox" checked={starredOnly}
                onChange={event => setStarredOnly(event.target.checked)} />
              Starred only
            </label>
            <button type="button" ref={editButton} disabled={selected.size !== 1}
              onClick={editTitle}>Edit title</button>
            <button type="button" disabled={!undo} onClick={undoEdit}>Undo edit</button>
          </div>
          {editing && (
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
        {matches.map(({ note, title }) => (
          <li key={note.title}>
            <input type="checkbox" aria-label={`Select ${title}`}
              checked={selected.has(note)} onChange={() => toggleSelection(note)} />
            {title}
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
