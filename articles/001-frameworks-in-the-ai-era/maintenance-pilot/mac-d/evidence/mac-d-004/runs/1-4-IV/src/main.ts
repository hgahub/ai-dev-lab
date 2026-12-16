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
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!
const failure = document.querySelector<HTMLElement>('#failure')!
const retry = failure.querySelector('button')!

const actions = document.querySelector<HTMLElement>('#actions')!
const selectionCount = document.querySelector<HTMLElement>('#selection-count')!
const starredOnly = document.querySelector<HTMLInputElement>('#starred-only')!

// Filtering and sorting preserve the original catalog objects, even for duplicate titles.
const selected = new Set<Note>()
const starred = new Set<Note>()
let matches: Note[] = []
let notes: Note[] | undefined
let views = readViews()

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

function updateSelectionCount() {
  selectionCount.textContent = `${selected.size} selected`
}

function render() {
  if (!notes) return
  matches = filterNotes(notes, search.value, topic.value)
  if (starredOnly.checked) matches = matches.filter(note => starred.has(note))
  if (sort.value) {
    const direction = sort.value === 'asc' ? 1 : -1
    matches.sort((a, b) => direction * a.title.localeCompare(b.title, 'en'))
  }
  status.textContent = countLabel(matches.length)
  list.replaceChildren(...matches.map(note => {
    const item = document.createElement('li')
    const tag = document.createElement('span')
    tag.textContent = note.topic
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.autocomplete = 'off'
    checkbox.setAttribute('aria-label', `Select ${note.title}`)
    checkbox.checked = selected.has(note)
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) selected.add(note)
      else selected.delete(note)
      updateSelectionCount()
    })
    if (starred.has(note)) {
      item.classList.add('starred')
      checkbox.setAttribute('aria-description', 'Starred')
    }
    item.append(checkbox, note.title, tag)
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
  actions.hidden = false
}

applyFilters(readFilters())
renderViews()

starredOnly.addEventListener('change', render)
actions.querySelector('#select-visible')!.addEventListener('click', () => {
  for (const note of matches) selected.add(note)
  updateSelectionCount()
  render()
})
actions.querySelector('#clear-selection')!.addEventListener('click', () => {
  selected.clear()
  updateSelectionCount()
  render()
})
actions.querySelector('#star-selected')!.addEventListener('click', () => {
  for (const note of selected) starred.add(note)
  render()
})

search.addEventListener('input', update)
topic.addEventListener('change', update)
sort.addEventListener('change', update)
document.querySelector('#reset')!.addEventListener('click', () => {
  starredOnly.checked = false
  applyFilters({ query: '', topic: '', sort: '' })
  update()
  search.focus()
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
