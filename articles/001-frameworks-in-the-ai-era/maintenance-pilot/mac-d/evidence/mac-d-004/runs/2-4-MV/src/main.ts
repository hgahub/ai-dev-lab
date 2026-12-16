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
const selectionCount = document.querySelector<HTMLElement>('#selection-count')!
const starredOnly = document.querySelector<HTMLInputElement>('#starred-only')!
const selectVisible = document.querySelector<HTMLButtonElement>('#select-visible')!
const clearSelection = document.querySelector<HTMLButtonElement>('#clear-selection')!
const starSelected = document.querySelector<HTMLButtonElement>('#star-selected')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!
const failure = document.querySelector<HTMLElement>('#failure')!
const retry = failure.querySelector('button')!

let notes: Note[] | undefined
let views = readViews()

// Filtering and sorting preserve the original catalog object identities.
const selected = new Set<Note>()
const starred = new Set<Note>()
let visibleNotes: Note[] = []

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

function renderSelectionCount() {
  selectionCount.textContent = `${selected.size} selected`
}

function createNoteItem(note: Note) {
  const item = document.createElement('li')
  const checkbox = document.createElement('input')
  checkbox.type = 'checkbox'
  checkbox.autocomplete = 'off'
  checkbox.setAttribute('aria-label', `Select ${note.title}`)
  checkbox.checked = selected.has(note)
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) selected.add(note)
    else selected.delete(note)
    renderSelectionCount()
  })

  const title = document.createElement('span')
  title.className = 'note-title'
  title.textContent = note.title
  item.append(checkbox, title)

  if (starred.has(note)) {
    const star = document.createElement('span')
    star.className = 'note-star'
    star.setAttribute('role', 'img')
    star.setAttribute('aria-label', 'Starred')
    item.append(star)
  }

  const tag = document.createElement('span')
  tag.className = 'note-topic'
  tag.textContent = note.topic
  item.append(tag)
  return item
}

function render() {
  if (!notes) return
  const matches = filterNotes(notes, search.value, topic.value)
  visibleNotes = starredOnly.checked ? matches.filter(note => starred.has(note)) : matches
  if (sort.value) {
    const direction = sort.value === 'asc' ? 1 : -1
    visibleNotes.sort((a, b) => direction * a.title.localeCompare(b.title, 'en'))
  }
  status.textContent = countLabel(visibleNotes.length)
  renderSelectionCount()
  list.replaceChildren(...visibleNotes.map(createNoteItem))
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
starredOnly.checked = false
renderViews()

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
selectVisible.addEventListener('click', () => {
  for (const note of visibleNotes) selected.add(note)
  render()
})
clearSelection.addEventListener('click', () => {
  selected.clear()
  render()
})
starSelected.addEventListener('click', () => {
  for (const note of selected) starred.add(note)
  render()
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
