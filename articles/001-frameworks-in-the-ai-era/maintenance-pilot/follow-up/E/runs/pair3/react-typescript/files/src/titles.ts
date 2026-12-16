const titlesKey = 'field-notes.titles'

export function readTitles(): Map<string, string> {
  const titles = new Map<string, string>()
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(titlesKey) ?? '{}')
    if (stored === null || typeof stored !== 'object' || Array.isArray(stored)) return titles
    for (const [original, title] of Object.entries(stored)) {
      if (typeof title === 'string' && title.trim() && title === title.trim()) {
        titles.set(original, title)
      }
    }
  } catch {
    return new Map<string, string>()
  }
  return titles
}

export function writeTitles(titles: Map<string, string>) {
  localStorage.setItem(titlesKey, JSON.stringify(Object.fromEntries(titles)))
}
