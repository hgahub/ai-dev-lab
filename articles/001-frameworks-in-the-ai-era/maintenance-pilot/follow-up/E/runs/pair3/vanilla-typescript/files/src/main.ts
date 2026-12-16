import { loadNotes, readFilters, readViews, writeFilters, writeViews } from './io'
import type { Filters } from './io'
import type { Note } from './model'
import { countLabel, filterNotes } from './model'

const search = document.querySelector<HTMLInputElement>('input[type="search"]')!
const topic = document.querySelector<HTMLSelectElement>('#topic')!
const sort = document.querySelector<HTMLSelectElement>('#sort')!
const viewsForm = document.querySelector<HTMLFormElement>('#views')!
const viewName = document.querySelector<HTMLInputElement>('#view-name')!
const savedViews = document.querySelector<HTMLSelectElement>('#saved-views')!
const viewError = document.querySelector<HTMLElement>('#view-error')!
const selection = document.querySelector<HTMLElement>('#selection')!
const selectedCount = document.querySelector<HTMLElement>('#selected-count')!
const starredOnly = document.querySelector<HTMLInputElement>('#starred-only')!
const editTitle = document.querySelector<HTMLButtonElement>('#edit-title')!
const undoEdit = document.querySelector<HTMLButtonElement>('#undo-edit')!
const titleEditor = document.querySelector<HTMLFormElement>('#title-editor')!
const newTitle = document.querySelector<HTMLInputElement>('#new-title')!
const cancelEdit = document.querySelector<HTMLButtonElement>('#cancel-edit')!
const titleError = document.querySelector<HTMLElement>('#title-error')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!
const failure = document.querySelector<HTMLElement>('#failure')!
const retry = failure.querySelector('button')!

let notes: Note[] | undefined
let views = readViews()
let visibleNotes: Note[] = []
const selected = new Set<Note>()
const starred = new Set<Note>()
const titlesKey = 'field-notes.titles'
const originalTitles = new Map<Note, string>()
let editing: Note | undefined
let lastEdit: { note: Note; title: string } | undefined

function restoreTitles(catalog: Note[]) {
  originalTitles.clear()
  for (const note of catalog) originalTitles.set(note, note.title)
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(titlesKey) ?? '[]')
    if (!Array.isArray(stored)) return
    const titles = new Map<string, string>()
    for (const entry of stored) {
      if (!Array.isArray(entry)) continue
      const [original, title] = entry
      if (typeof original === 'string' && typeof title === 'string' && title.trim()) {
        titles.set(original, title.trim())
      }
    }
    const restored = catalog.map(note => titles.get(note.title) ?? note.title)
    if (new Set(restored.map(title => title.toLowerCase())).size !== catalog.length) return
    catalog.forEach((note, index) => {
      note.title = restored[index]
    })
  } catch {
    // Keep the original catalog usable if storage is unavailable or malformed.
  }
}

function clearTitleError() {
  titleError.hidden = true
  titleError.textContent = ''
  newTitle.removeAttribute('aria-invalid')
}

function showTitleError(message: string) {
  titleError.textContent = message
  titleError.hidden = false
}

function closeEditor() {
  editing = undefined
  titleEditor.hidden = true
  newTitle.value = ''
  clearTitleError()
}

function persistTitle(target: Note, title: string): boolean {
  const changes = new Map<string, string>()
  for (const [note, original] of originalTitles) {
    const next = note === target ? title : note.title
    if (next !== original) changes.set(original, next)
  }
  try {
    localStorage.setItem(titlesKey, JSON.stringify([...changes]))
  } catch {
    showTitleError('Save failed')
    return false
  }
  target.title = title
  return true
}

function currentFilters(): Filters {
  return { query: search.value, topic: topic.value, sort: sort.value }
}

function applyFilters(filters: Filters) {
  search.value = filters.query
  topic.value = filters.topic
  sort.value = filters.sort
}

function renderViews() {
  savedViews.replaceChildren(new Option('', ''))
  for (const name of views.keys()) {
    savedViews.add(new Option(name, name))
  }
}

function renderSelectedCount() {
  selectedCount.textContent = `${selected.size} selected`
  editTitle.disabled = selected.size !== 1
  undoEdit.disabled = !lastEdit
  if (editing && (selected.size !== 1 || !selected.has(editing))) closeEditor()
}

function render() {
  if (!notes) return
  const matches = filterNotes(notes, search.value, topic.value)
    .filter(note => !starredOnly.checked || starred.has(note))
  if (sort.value) {
    const direction = sort.value === 'asc' ? 1 : -1
    matches.sort((a, b) => direction * a.title.localeCompare(b.title, 'en'))
  }
  visibleNotes = matches
  renderSelectedCount()
  status.textContent = countLabel(matches.length)
  list.replaceChildren(...matches.map(note => {
    const item = document.createElement('li')
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.autocomplete = 'off'
    checkbox.setAttribute('aria-label', `Select ${note.title}`)
    checkbox.checked = selected.has(note)
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(note)
      else selected.delete(note)
      renderSelectedCount()
    })
    item.append(checkbox, note.title)
    if (starred.has(note)) {
      const star = document.createElement('i')
      star.className = 'star'
      star.setAttribute('role', 'img')
      star.setAttribute('aria-label', 'Starred')
      item.append(star)
    }
    const tag = document.createElement('span')
    tag.textContent = note.topic
    item.append(tag)
    return item
  }))
}

function update() {
  savedViews.value = ''
  writeFilters(currentFilters())
  render()
}

function clearViewError() {
  viewError.hidden = true
  viewError.textContent = ''
  viewName.removeAttribute('aria-invalid')
}

function showViewError(message: string) {
  viewError.textContent = message
  viewError.hidden = false
}

async function load() {
  failure.hidden = true
  viewsForm.hidden = true
  selection.hidden = true
  status.textContent = 'Loading…'
  try {
    notes = await loadNotes()
    restoreTitles(notes)
  } catch {
    status.textContent = ''
    failure.hidden = false
    return
  }
  render()
  viewsForm.hidden = false
  selection.hidden = false
}

applyFilters(readFilters())
renderViews()
starredOnly.checked = false

search.addEventListener('input', update)
topic.addEventListener('change', update)
sort.addEventListener('change', update)
document.querySelector('#reset')!.addEventListener('click', () => {
  applyFilters({ query: '', topic: '', sort: '' })
  starredOnly.checked = false
  update()
  search.focus()
})

starredOnly.addEventListener('change', render)
document.querySelector('#select-visible')!.addEventListener('click', () => {
  for (const note of visibleNotes) selected.add(note)
  render()
})
document.querySelector('#clear-selection')!.addEventListener('click', () => {
  selected.clear()
  render()
})
document.querySelector('#star-selected')!.addEventListener('click', () => {
  for (const note of selected) starred.add(note)
  render()
})

editTitle.addEventListener('click', () => {
  if (selected.size !== 1) return
  const [note] = selected
  if (editing !== note) {
    editing = note
    clearTitleError()
    newTitle.value = note.title
    titleEditor.hidden = false
  }
  newTitle.focus()
})

newTitle.addEventListener('input', clearTitleError)
cancelEdit.addEventListener('click', () => {
  closeEditor()
  editTitle.focus()
})

titleEditor.addEventListener('submit', event => {
  event.preventDefault()
  const note = editing
  if (!notes || !note || selected.size !== 1 || !selected.has(note)) return
  clearTitleError()
  const title = newTitle.value.trim()
  const duplicate = notes.some(other =>
    other !== note && other.title.toLowerCase() === title.toLowerCase()
  )
  if (!title || duplicate) {
    newTitle.setAttribute('aria-invalid', 'true')
    showTitleError(title ? 'Title exists' : 'Title required')
    newTitle.focus()
    return
  }
  if (title !== note.title) {
    const previous = note.title
    if (!persistTitle(note, title)) {
      newTitle.focus()
      return
    }
    lastEdit = { note, title: previous }
  }
  closeEditor()
  render()
  editTitle.focus()
})

undoEdit.addEventListener('click', () => {
  if (!lastEdit) return
  clearTitleError()
  if (!persistTitle(lastEdit.note, lastEdit.title)) return
  lastEdit = undefined
  closeEditor()
  render()
  if (!editTitle.disabled) editTitle.focus()
  else search.focus()
})

viewName.addEventListener('input', clearViewError)
viewsForm.addEventListener('submit', event => {
  event.preventDefault()
  clearViewError()
  const name = viewName.value.trim()
  if (!name) {
    viewName.setAttribute('aria-invalid', 'true')
    showViewError('Name required')
    viewName.focus()
    return
  }
  const nextViews = new Map(views)
  nextViews.set(name, currentFilters())
  try {
    writeViews(nextViews)
  } catch {
    showViewError('Could not save view.')
    return
  }
  views = nextViews
  viewName.value = name
  renderViews()
})

savedViews.addEventListener('change', () => {
  const filters = views.get(savedViews.value)
  if (!filters) return
  applyFilters(filters)
  writeFilters(currentFilters(), true)
  render()
})

// Keep native arrow-key navigation intact, then allow the same view to be recalled again.
savedViews.addEventListener('blur', () => {
  savedViews.value = ''
})

window.addEventListener('popstate', () => {
  applyFilters(readFilters())
  savedViews.value = ''
  render()
})

retry.addEventListener('click', () => {
  search.focus()
  void load()
})
void load()
