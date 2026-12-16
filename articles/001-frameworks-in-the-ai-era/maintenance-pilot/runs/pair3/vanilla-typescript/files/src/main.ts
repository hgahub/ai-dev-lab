import { loadNotes, readFilters, readViews, writeFilters, writeViews } from './io'
import type { Filters, Note } from './model'
import { countLabel, filterNotes } from './model'

const search = document.querySelector<HTMLInputElement>('#search')!
const topic = document.querySelector<HTMLSelectElement>('#topic')!
const reset = document.querySelector<HTMLButtonElement>('#reset')!
const viewsPanel = document.querySelector<HTMLElement>('#views')!
const sort = document.querySelector<HTMLSelectElement>('#sort')!
const viewName = document.querySelector<HTMLInputElement>('#view-name')!
const saveView = document.querySelector<HTMLButtonElement>('#save-view')!
const savedViews = document.querySelector<HTMLSelectElement>('#saved-views')!
const viewError = document.querySelector<HTMLElement>('#view-error')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!
const failure = document.querySelector<HTMLElement>('#failure')!
const retry = failure.querySelector('button')!

let notes: Note[] | undefined
let views = readViews()

function currentFilters(): Filters {
  return {
    query: search.value,
    topic: topic.value,
    sort: sort.value === 'asc' || sort.value === 'desc' ? sort.value : ''
  }
}

function applyFilters(filters: Filters) {
  search.value = filters.query
  topic.value = filters.topic
  sort.value = filters.sort
  savedViews.value = ''
}

function render() {
  if (!notes) return
  const matches = filterNotes(notes, search.value, topic.value)
  if (sort.value) {
    const direction = sort.value === 'asc' ? 1 : -1
    matches.sort((a, b) => direction * a.title.localeCompare(b.title, 'en'))
  }
  status.textContent = countLabel(matches.length)
  list.replaceChildren(...matches.map(note => {
    const item = document.createElement('li')
    const tag = document.createElement('span')
    tag.textContent = note.topic
    item.append(note.title, tag)
    return item
  }))
}

function renderViews() {
  savedViews.replaceChildren(new Option('', ''))
  for (const name of views.keys()) {
    savedViews.add(new Option(name, name))
  }
}

function showViewError(message: string) {
  viewError.textContent = message
  viewError.hidden = !message
}

function update() {
  savedViews.value = ''
  writeFilters(currentFilters())
  render()
}

async function load() {
  failure.hidden = true
  viewsPanel.hidden = true
  status.textContent = 'Loading…'
  try {
    notes = await loadNotes()
  } catch {
    status.textContent = ''
    failure.hidden = false
    return
  }
  render()
  renderViews()
  viewsPanel.hidden = false
}

search.addEventListener('input', update)
topic.addEventListener('change', update)
sort.addEventListener('change', update)
reset.addEventListener('click', () => {
  applyFilters({ query: '', topic: '', sort: '' })
  showViewError('')
  update()
  search.focus()
})

viewName.addEventListener('input', () => showViewError(''))
saveView.addEventListener('click', () => {
  const name = viewName.value.trim()
  if (!name) {
    showViewError('Name required')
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
  showViewError('')
  renderViews()
})

savedViews.addEventListener('change', () => {
  const filters = views.get(savedViews.value)
  if (!filters) return
  applyFilters(filters)
  showViewError('')
  writeFilters(filters, 'push')
  render()
})

window.addEventListener('popstate', () => {
  applyFilters(readFilters())
  showViewError('')
  render()
})

retry.addEventListener('click', () => {
  search.focus()
  void load()
})

applyFilters(readFilters())
void load()
