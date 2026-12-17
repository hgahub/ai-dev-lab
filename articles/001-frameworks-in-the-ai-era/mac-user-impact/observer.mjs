// Executed before the application scripts. Never mutate the document.
export function observe({ notes, stage, minimal }) {
  const m = (window.__impact = { frames: [], trusted: true, stable: true, fcp: null, lcp: null })
  const now = () => performance.now()
  m.origin = performance.timeOrigin
  if (!minimal) {
    setTimeout(
      () => {
        if (m.list == null || m.list > 15000) window.__timeout('list-timeout')
      },
      Math.max(0, 15000 - now()),
    )
    setTimeout(() => window.__timeout('result-timeout'), Math.max(0, 20000 - now()))
  }
  addEventListener('pageshow', (e) => (m.persisted = e.persisted))
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') m.fcp = e.startTime
  }).observe({ type: 'paint', buffered: true })
  if (minimal) return
  new PerformanceObserver((l) => {
    for (const e of l.getEntries())
      if (!m.pointer || e.startTime < m.pointer)
        m.lcp = { time: e.startTime, tag: e.element?.tagName ?? null }
  }).observe({ type: 'largest-contentful-paint', buffered: true })
  const search = () => document.querySelector('input[type=search]')
  for (const [name, key] of [
    ['pointerdown', 'pointer'],
    ['keydown', 'key'],
    ['input', 'input'],
  ]) {
    addEventListener(
      name,
      (e) => {
        if (m[key] != null) return
        m[key] = e.timeStamp
        m[key + 'Handled'] = now()
        m.trusted &&= e.isTrusted && e.target === search() && (key !== 'key' || e.key === 'm')
        if (key === 'key') m.focus = document.activeElement === search()
      },
      true,
    )
  }
  function center(el) {
    if (!el || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return
    const { x, y, width, height } = el.getBoundingClientRect(),
      cx = x + width / 2,
      cy = y + height / 2
    if (
      width &&
      height &&
      cx >= 0 &&
      cy >= 0 &&
      cx < innerWidth &&
      cy < innerHeight &&
      el.contains(document.elementFromPoint(cx, cy))
    )
      return { x: cx, y: cy }
  }
  function check(result) {
    const field = search(),
      point = center(field)
    if (
      !point ||
      field.disabled ||
      field.readOnly ||
      field.value !== (result ? 'm' : '') ||
      document.visibilityState !== 'visible' ||
      !document.hasFocus()
    )
      return
    if (
      document.querySelector('select')?.value !== '' ||
      [...document.querySelectorAll('[role=alert]')].some((e) =>
        e.checkVisibility({ visibilityProperty: true }),
      ) ||
      !document.styleSheets.length
    )
      return
    const status = document.querySelector('[role=status]'),
      rows = document.querySelectorAll('ul[aria-label="Notes"] > li')
    if (!center(status) || status.textContent !== (result ? '1 note' : '9 notes') || !center(rows[0])) return
    const wanted = result ? [notes[8]] : notes
    if (
      rows.length === wanted.length &&
      wanted.every(({ title, topic }, i) => rows[i].textContent.trim() === title + topic)
    )
      return point
  }
  let last,
    first,
    dirty = true
  const observer = new MutationObserver(() => {
    dirty = true
  })
  observer.observe(document, { subtree: true, attributes: true, characterData: true, childList: true })
  addEventListener('load', () => (dirty = true), true)
  addEventListener('input', () => (dirty = true), true)
  addEventListener('focus', () => (dirty = true), true)
  function frame() {
    const t = now()
    if (last != null) m.frames.push(t - last)
    last = t
    const result = m.list != null
    if (result && !dirty && first == null) {
      requestAnimationFrame(frame)
      return
    }
    dirty = false
    const point = check(result)
    if (m.result != null) {
      if (!point) m.stable = false
    } else if (!point) first = null
    else if (first == null) first = t
    else if (!result) {
      m.listFirst = first
      m.list = now()
      first = null
      if (m.list <= 15000) window.__ready(point)
    } else {
      m.resultFirst = first
      m.result = now()
      first = null
      if (m.result <= 20000 && m.list <= 15000) window.__done()
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  window.__snapshot = () => {
    const nav = performance.getEntriesByType('navigation')[0]
    m.ttfb = nav.responseStart
    m.nav = nav.type
    m.urlOK = stage === 'A' || new URL(location.href).searchParams.get('q') === 'm'
    m.stable &&= !!check(true)
    return m
  }
}
