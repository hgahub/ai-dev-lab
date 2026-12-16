import notes from './catalog.json'
import { countLabel, filterNotes } from './model'

const search = document.querySelector('input')!
const topic = document.querySelector('select')!
const status = document.querySelector('[role="status"]')!
const list = document.querySelector('ul')!

function render() {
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

search.addEventListener('input', render)
topic.addEventListener('change', render)
document.querySelector('button')!.addEventListener('click', () => {
  search.value = ''
  topic.value = ''
  render()
  search.focus()
})
render()
