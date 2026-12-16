import { loadNotes, readFilters, writeFilters } from './io'
import type { Note } from './model'
import { countLabel, filterNotes } from './model'

const search = document.querySelector('input')!
const topic = document.querySelector('select')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!

const failure = document.querySelector<HTMLElement>('#failure')!
const retry = failure.querySelector('button')!
const initial = readFilters()
search.value = initial.query
topic.value = initial.topic
let notes: Note[] | undefined

function render() {
  if (!notes) return
  const matches = filterNotes(notes, search.value, topic.value)
  status.textContent = countLabel(matches.length)
  list.replaceChildren(...matches.map(note => {
    const item = document.createElement('li')
    const tag = document.createElement('span')
    tag.textContent = note.topic
    item.append(note.title, tag)
    return item
  }))
}

function update() {
  writeFilters(search.value, topic.value)
  render()
}

async function load() {
  failure.hidden = true
  status.textContent = 'Loading…'
  try {
    notes = await loadNotes()
  } catch {
    status.textContent = ''
    failure.hidden = false
    return
  }
  render()
}

search.addEventListener('input', update)
topic.addEventListener('change', update)
document.querySelector('.filters button')!.addEventListener('click', () => {
  search.value = ''
  topic.value = ''
  update()
  search.focus()
})
retry.addEventListener('click', () => {
  search.focus()
  void load()
})
void load()
